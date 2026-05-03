const express = require('express');
const router = express.Router();
const database = require('../database');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

router.get('/', async (req, res) => {
  try {
    const { name, id, category_id, status, page = 1, pageSize = 10 } = req.query;
    
    let sql = `SELECT p.*, c.name as category_name FROM products p 
               LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1`;
    let params = [];
    let countSql = `SELECT COUNT(*) as total FROM products p WHERE 1=1`;
    let countParams = [];

    if (name) {
      sql += ` AND p.title LIKE ?`;
      countSql += ` AND p.title LIKE ?`;
      const searchTerm = `%${name}%`;
      params.push(searchTerm);
      countParams.push(searchTerm);
    }

    if (id) {
      sql += ` AND p.id = ?`;
      countSql += ` AND p.id = ?`;
      params.push(id);
      countParams.push(id);
    }

    if (category_id) {
      sql += ` AND p.category_id = ?`;
      countSql += ` AND p.category_id = ?`;
      params.push(category_id);
      countParams.push(category_id);
    }

    if (status) {
      sql += ` AND p.status = ?`;
      countSql += ` AND p.status = ?`;
      params.push(status);
      countParams.push(status);
    }

    sql += ` ORDER BY p.created_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const products = await database.all(sql, params);

    for (let product of products) {
      const skus = await database.all(
        `SELECT * FROM product_skus WHERE product_id = ?`,
        [product.id]
      );
      product.skus = skus;

      const images = await database.all(
        `SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order`,
        [product.id]
      );
      product.images = images;
    }

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('获取商品列表失败:', error);
    res.status(500).json({ success: false, message: '获取商品列表失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const product = await database.get(
      `SELECT p.*, c.name as category_name FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.id = ?`,
      [id]
    );

    if (!product) {
      return res.status(404).json({ success: false, message: '商品不存在' });
    }

    const skus = await database.all(
      `SELECT * FROM product_skus WHERE product_id = ?`,
      [id]
    );
    product.skus = skus;

    const images = await database.all(
      `SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order`,
      [id]
    );
    product.images = images;

    res.json({ success: true, data: product });
  } catch (error) {
    console.error('获取商品详情失败:', error);
    res.status(500).json({ success: false, message: '获取商品详情失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      original_price,
      selling_price,
      category_id,
      status = 'draft',
      is_recommended = 0,
      skus = [],
      images = []
    } = req.body;

    if (!title || !original_price || !selling_price) {
      return res.status(400).json({ success: false, message: '商品标题和价格为必填项' });
    }

    const result = await database.run(
      `INSERT INTO products (title, description, original_price, selling_price, category_id, status, is_recommended)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, description, original_price, selling_price, category_id, status, is_recommended]
    );

    const productId = result.lastID;

    if (skus && skus.length > 0) {
      for (let sku of skus) {
        await database.run(
          `INSERT INTO product_skus (product_id, specs, price, stock, status)
           VALUES (?, ?, ?, ?, ?)`,
          [productId, JSON.stringify(sku.specs), sku.price, sku.stock, sku.status || 'active']
        );
      }
    }

    if (images && images.length > 0) {
      for (let i = 0; i < images.length; i++) {
        await database.run(
          `INSERT INTO product_images (product_id, image_url, sort_order)
           VALUES (?, ?, ?)`,
          [productId, images[i].url, i]
        );
      }
    }

    res.json({ success: true, message: '商品创建成功', data: { id: productId } });
  } catch (error) {
    console.error('创建商品失败:', error);
    res.status(500).json({ success: false, message: '创建商品失败' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      original_price,
      selling_price,
      category_id,
      status,
      is_recommended,
      skus = [],
      images = []
    } = req.body;

    const existingProduct = await database.get(
      `SELECT * FROM products WHERE id = ?`,
      [id]
    );

    if (!existingProduct) {
      return res.status(404).json({ success: false, message: '商品不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (title !== undefined) { updateFields.push('title = ?'); updateValues.push(title); }
    if (description !== undefined) { updateFields.push('description = ?'); updateValues.push(description); }
    if (original_price !== undefined) { updateFields.push('original_price = ?'); updateValues.push(original_price); }
    if (selling_price !== undefined) { updateFields.push('selling_price = ?'); updateValues.push(selling_price); }
    if (category_id !== undefined) { updateFields.push('category_id = ?'); updateValues.push(category_id); }
    if (status !== undefined) { updateFields.push('status = ?'); updateValues.push(status); }
    if (is_recommended !== undefined) { updateFields.push('is_recommended = ?'); updateValues.push(is_recommended); }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    if (skus && skus.length > 0) {
      await database.run(`DELETE FROM product_skus WHERE product_id = ?`, [id]);
      
      for (let sku of skus) {
        await database.run(
          `INSERT INTO product_skus (product_id, specs, price, stock, status)
           VALUES (?, ?, ?, ?, ?)`,
          [id, JSON.stringify(sku.specs), sku.price, sku.stock, sku.status || 'active']
        );
      }
    }

    if (images && images.length > 0) {
      await database.run(`DELETE FROM product_images WHERE product_id = ?`, [id]);
      
      for (let i = 0; i < images.length; i++) {
        await database.run(
          `INSERT INTO product_images (product_id, image_url, sort_order)
           VALUES (?, ?, ?)`,
          [id, images[i].url, i]
        );
      }
    }

    res.json({ success: true, message: '商品更新成功' });
  } catch (error) {
    console.error('更新商品失败:', error);
    res.status(500).json({ success: false, message: '更新商品失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existingProduct = await database.get(
      `SELECT * FROM products WHERE id = ?`,
      [id]
    );

    if (!existingProduct) {
      return res.status(404).json({ success: false, message: '商品不存在' });
    }

    await database.run(`DELETE FROM product_skus WHERE product_id = ?`, [id]);
    await database.run(`DELETE FROM product_images WHERE product_id = ?`, [id]);
    await database.run(`DELETE FROM products WHERE id = ?`, [id]);

    res.json({ success: true, message: '商品删除成功' });
  } catch (error) {
    console.error('删除商品失败:', error);
    res.status(500).json({ success: false, message: '删除商品失败' });
  }
});

router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, is_recommended } = req.body;

    const existingProduct = await database.get(
      `SELECT * FROM products WHERE id = ?`,
      [id]
    );

    if (!existingProduct) {
      return res.status(404).json({ success: false, message: '商品不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }

    if (is_recommended !== undefined) {
      updateFields.push('is_recommended = ?');
      updateValues.push(is_recommended);
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    res.json({ success: true, message: '商品状态更新成功' });
  } catch (error) {
    console.error('更新商品状态失败:', error);
    res.status(500).json({ success: false, message: '更新商品状态失败' });
  }
});

router.post('/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '没有上传图片' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, data: { url: imageUrl, filename: req.file.filename } });
  } catch (error) {
    console.error('上传图片失败:', error);
    res.status(500).json({ success: false, message: '上传图片失败' });
  }
});

module.exports = router;
