const express = require('express');
const router = express.Router();
const database = require('../database');

router.get('/', async (req, res) => {
  try {
    const { parent_id } = req.query;
    
    let sql = `SELECT * FROM categories WHERE 1=1`;
    let params = [];

    if (parent_id !== undefined) {
      sql += ` AND parent_id = ?`;
      params.push(parent_id);
    }

    sql += ` ORDER BY sort_order, created_at`;

    const categories = await database.all(sql, params);
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('获取分类列表失败:', error);
    res.status(500).json({ success: false, message: '获取分类列表失败' });
  }
});

router.get('/tree', async (req, res) => {
  try {
    const allCategories = await database.all(
      `SELECT * FROM categories ORDER BY sort_order, created_at`
    );

    const buildTree = (parentId = 0) => {
      const children = allCategories.filter(cat => cat.parent_id === parentId);
      return children.map(cat => ({
        ...cat,
        children: buildTree(cat.id)
      }));
    };

    const categoryTree = buildTree(0);
    res.json({ success: true, data: categoryTree });
  } catch (error) {
    console.error('获取分类树失败:', error);
    res.status(500).json({ success: false, message: '获取分类树失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const category = await database.get(
      `SELECT * FROM categories WHERE id = ?`,
      [id]
    );

    if (!category) {
      return res.status(404).json({ success: false, message: '分类不存在' });
    }

    res.json({ success: true, data: category });
  } catch (error) {
    console.error('获取分类详情失败:', error);
    res.status(500).json({ success: false, message: '获取分类详情失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, parent_id = 0, sort_order = 0 } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: '分类名称为必填项' });
    }

    if (parent_id > 0) {
      const parentCategory = await database.get(
        `SELECT * FROM categories WHERE id = ?`,
        [parent_id]
      );

      if (!parentCategory) {
        return res.status(400).json({ success: false, message: '父分类不存在' });
      }
    }

    const result = await database.run(
      `INSERT INTO categories (name, parent_id, sort_order) VALUES (?, ?, ?)`,
      [name, parent_id, sort_order]
    );

    res.json({
      success: true,
      message: '分类创建成功',
      data: { id: result.lastID }
    });
  } catch (error) {
    console.error('创建分类失败:', error);
    res.status(500).json({ success: false, message: '创建分类失败' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, parent_id, sort_order } = req.body;

    const existingCategory = await database.get(
      `SELECT * FROM categories WHERE id = ?`,
      [id]
    );

    if (!existingCategory) {
      return res.status(404).json({ success: false, message: '分类不存在' });
    }

    if (parent_id !== undefined && parent_id > 0) {
      if (parseInt(parent_id) === parseInt(id)) {
        return res.status(400).json({ success: false, message: '不能将自己设为父分类' });
      }

      const parentCategory = await database.get(
        `SELECT * FROM categories WHERE id = ?`,
        [parent_id]
      );

      if (!parentCategory) {
        return res.status(400).json({ success: false, message: '父分类不存在' });
      }
    }

    const updateFields = [];
    const updateValues = [];

    if (name !== undefined) { updateFields.push('name = ?'); updateValues.push(name); }
    if (parent_id !== undefined) { updateFields.push('parent_id = ?'); updateValues.push(parent_id); }
    if (sort_order !== undefined) { updateFields.push('sort_order = ?'); updateValues.push(sort_order); }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE categories SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    res.json({ success: true, message: '分类更新成功' });
  } catch (error) {
    console.error('更新分类失败:', error);
    res.status(500).json({ success: false, message: '更新分类失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existingCategory = await database.get(
      `SELECT * FROM categories WHERE id = ?`,
      [id]
    );

    if (!existingCategory) {
      return res.status(404).json({ success: false, message: '分类不存在' });
    }

    const childCategories = await database.all(
      `SELECT * FROM categories WHERE parent_id = ?`,
      [id]
    );

    if (childCategories.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '该分类下有子分类，请先删除或移动子分类' 
      });
    }

    const products = await database.all(
      `SELECT * FROM products WHERE category_id = ?`,
      [id]
    );

    if (products.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '该分类下有商品，请先删除或移动商品' 
      });
    }

    await database.run(`DELETE FROM categories WHERE id = ?`, [id]);

    res.json({ success: true, message: '分类删除成功' });
  } catch (error) {
    console.error('删除分类失败:', error);
    res.status(500).json({ success: false, message: '删除分类失败' });
  }
});

module.exports = router;
