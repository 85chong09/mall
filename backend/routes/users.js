const express = require('express');
const router = express.Router();
const database = require('../database');

const syncUsersFromOrders = async () => {
  try {
    const usersFromOrders = await database.all(`
      SELECT DISTINCT user_id, user_name, user_phone, MIN(created_at) as first_order_time
      FROM orders
      WHERE user_id > 0
      GROUP BY user_id, user_name, user_phone
    `);

    for (const user of usersFromOrders) {
      const existingUser = await database.get(
        `SELECT id FROM users WHERE id = ?`,
        [user.user_id]
      );

      if (!existingUser) {
        await database.run(
          `INSERT INTO users (id, nickname, phone, created_at) VALUES (?, ?, ?, ?)`,
          [user.user_id, user.user_name, user.user_phone, user.first_order_time]
        );
      }
    }
  } catch (error) {
    console.error('从订单同步用户数据失败:', error);
  }
};

router.get('/', async (req, res) => {
  try {
    const { 
      nickname, 
      phone, 
      tag,
      page = 1, 
      pageSize = 10 
    } = req.query;

    await syncUsersFromOrders();
    
    let sql = `SELECT u.*, 
               (SELECT GROUP_CONCAT(tag_name) FROM user_tags ut WHERE ut.user_id = u.id) as tags,
               (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) as order_count,
               (SELECT COUNT(*) FROM user_coupons uc WHERE uc.user_id = u.id) as coupon_count
               FROM users u WHERE 1=1`;
    let params = [];
    let countSql = `SELECT COUNT(DISTINCT u.id) as total FROM users u WHERE 1=1`;
    let countParams = [];

    if (nickname) {
      sql += ` AND u.nickname LIKE ?`;
      countSql += ` AND u.nickname LIKE ?`;
      const searchTerm = `%${nickname}%`;
      params.push(searchTerm);
      countParams.push(searchTerm);
    }

    if (phone) {
      sql += ` AND u.phone LIKE ?`;
      countSql += ` AND u.phone LIKE ?`;
      const searchTerm = `%${phone}%`;
      params.push(searchTerm);
      countParams.push(searchTerm);
    }

    if (tag) {
      sql += ` AND EXISTS (SELECT 1 FROM user_tags ut WHERE ut.user_id = u.id AND ut.tag_name = ?)`;
      countSql += ` AND EXISTS (SELECT 1 FROM user_tags ut WHERE ut.user_id = u.id AND ut.tag_name = ?)`;
      params.push(tag);
      countParams.push(tag);
    }

    sql += ` ORDER BY u.created_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const users = await database.all(sql, params);

    for (let user of users) {
      const userTags = await database.all(
        `SELECT id, tag_name FROM user_tags WHERE user_id = ?`,
        [user.id]
      );
      user.tags = userTags;
    }

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).json({ success: false, message: '获取用户列表失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const user = await database.get(
      `SELECT u.*, 
       (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) as order_count,
       (SELECT COUNT(*) FROM user_coupons uc WHERE uc.user_id = u.id) as coupon_count
       FROM users u WHERE u.id = ?`,
      [id]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    const userTags = await database.all(
      `SELECT id, tag_name FROM user_tags WHERE user_id = ?`,
      [id]
    );
    user.tags = userTags;

    const addresses = await database.all(`
      SELECT DISTINCT receiver_name, receiver_phone, receiver_address
      FROM orders
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 10
    `, [id]);
    user.addresses = addresses;

    const orders = await database.all(`
      SELECT id, order_no, total_amount, discount_amount, pay_amount, 
             pay_status, order_status, created_at, paid_at
      FROM orders
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [id]);

    for (let order of orders) {
      const items = await database.all(
        `SELECT product_title, sku_specs, price, quantity, subtotal FROM order_items WHERE order_id = ?`,
        [order.id]
      );
      order.items = items;
    }
    user.orders = orders;

    const userCoupons = await database.all(`
      SELECT uc.*, c.name, c.type, c.discount_value, c.min_amount, c.start_time, c.end_time, c.description
      FROM user_coupons uc
      LEFT JOIN coupons c ON uc.coupon_id = c.id
      WHERE uc.user_id = ?
      ORDER BY uc.received_at DESC
    `, [id]);

    user.unusedCoupons = userCoupons.filter(c => c.status === 'unused');
    user.usedCoupons = userCoupons.filter(c => c.status === 'used');
    user.expiredCoupons = userCoupons.filter(c => c.status === 'expired');

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('获取用户详情失败:', error);
    res.status(500).json({ success: false, message: '获取用户详情失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { nickname, phone } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, message: '手机号为必填项' });
    }

    const existingUser = await database.get(
      `SELECT id FROM users WHERE phone = ?`,
      [phone]
    );

    if (existingUser) {
      return res.status(400).json({ success: false, message: '该手机号已被使用' });
    }

    const result = await database.run(
      `INSERT INTO users (nickname, phone) VALUES (?, ?)`,
      [nickname || null, phone]
    );

    res.json({ 
      success: true, 
      message: '用户创建成功', 
      data: { id: result.lastID } 
    });
  } catch (error) {
    console.error('创建用户失败:', error);
    res.status(500).json({ success: false, message: '创建用户失败' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nickname, phone } = req.body;

    const user = await database.get(
      `SELECT * FROM users WHERE id = ?`,
      [id]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    if (phone && phone !== user.phone) {
      const existingUser = await database.get(
        `SELECT id FROM users WHERE phone = ? AND id != ?`,
        [phone, id]
      );

      if (existingUser) {
        return res.status(400).json({ success: false, message: '该手机号已被使用' });
      }
    }

    const updateFields = [];
    const updateValues = [];

    if (nickname !== undefined) {
      updateFields.push('nickname = ?');
      updateValues.push(nickname);
    }
    if (phone !== undefined) {
      updateFields.push('phone = ?');
      updateValues.push(phone);
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    res.json({ success: true, message: '用户信息更新成功' });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({ success: false, message: '更新用户信息失败' });
  }
});

router.post('/:id/tags', async (req, res) => {
  try {
    const { id } = req.params;
    const { tag_name } = req.body;

    if (!tag_name) {
      return res.status(400).json({ success: false, message: '标签名称为必填项' });
    }

    const user = await database.get(
      `SELECT * FROM users WHERE id = ?`,
      [id]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    const existingTag = await database.get(
      `SELECT * FROM user_tags WHERE user_id = ? AND tag_name = ?`,
      [id, tag_name]
    );

    if (existingTag) {
      return res.status(400).json({ success: false, message: '该标签已存在' });
    }

    const result = await database.run(
      `INSERT INTO user_tags (user_id, tag_name) VALUES (?, ?)`,
      [id, tag_name]
    );

    res.json({ 
      success: true, 
      message: '标签添加成功', 
      data: { id: result.lastID, tag_name } 
    });
  } catch (error) {
    console.error('添加标签失败:', error);
    res.status(500).json({ success: false, message: '添加标签失败' });
  }
});

router.delete('/:id/tags/:tagId', async (req, res) => {
  try {
    const { id, tagId } = req.params;

    const tag = await database.get(
      `SELECT * FROM user_tags WHERE id = ? AND user_id = ?`,
      [tagId, id]
    );

    if (!tag) {
      return res.status(404).json({ success: false, message: '标签不存在' });
    }

    await database.run(
      `DELETE FROM user_tags WHERE id = ?`,
      [tagId]
    );

    res.json({ success: true, message: '标签删除成功' });
  } catch (error) {
    console.error('删除标签失败:', error);
    res.status(500).json({ success: false, message: '删除标签失败' });
  }
});

router.get('/search/select', async (req, res) => {
  try {
    const { keyword, page = 1, pageSize = 20 } = req.query;

    await syncUsersFromOrders();

    let sql = `SELECT id, nickname, phone FROM users WHERE 1=1`;
    let params = [];
    let countSql = `SELECT COUNT(*) as total FROM users WHERE 1=1`;
    let countParams = [];

    if (keyword) {
      sql += ` AND (nickname LIKE ? OR phone LIKE ?)`;
      countSql += ` AND (nickname LIKE ? OR phone LIKE ?)`;
      const searchTerm = `%${keyword}%`;
      params.push(searchTerm, searchTerm);
      countParams.push(searchTerm, searchTerm);
    }

    sql += ` ORDER BY created_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const users = await database.all(sql, params);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('搜索用户失败:', error);
    res.status(500).json({ success: false, message: '搜索用户失败' });
  }
});

router.get('/tags/list', async (req, res) => {
  try {
    const tags = await database.all(`
      SELECT tag_name, COUNT(*) as user_count
      FROM user_tags
      GROUP BY tag_name
      ORDER BY user_count DESC
    `);

    res.json({ success: true, data: tags });
  } catch (error) {
    console.error('获取标签列表失败:', error);
    res.status(500).json({ success: false, message: '获取标签列表失败' });
  }
});

module.exports = router;
