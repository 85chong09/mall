const express = require('express');
const router = express.Router();
const database = require('../database');

router.get('/', async (req, res) => {
  try {
    const { 
      type, 
      status,
      distribution_type,
      page = 1, 
      pageSize = 10 
    } = req.query;
    
    let sql = `SELECT * FROM coupons WHERE 1=1`;
    let params = [];
    let countSql = `SELECT COUNT(*) as total FROM coupons WHERE 1=1`;
    let countParams = [];

    if (type) {
      sql += ` AND type = ?`;
      countSql += ` AND type = ?`;
      params.push(type);
      countParams.push(type);
    }

    if (status) {
      sql += ` AND status = ?`;
      countSql += ` AND status = ?`;
      params.push(status);
      countParams.push(status);
    }

    if (distribution_type) {
      sql += ` AND distribution_type = ?`;
      countSql += ` AND distribution_type = ?`;
      params.push(distribution_type);
      countParams.push(distribution_type);
    }

    sql += ` ORDER BY created_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const coupons = await database.all(sql, params);

    res.json({
      success: true,
      data: {
        coupons,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('获取优惠券列表失败:', error);
    res.status(500).json({ success: false, message: '获取优惠券列表失败' });
  }
});

router.get('/public', async (req, res) => {
  try {
    const now = new Date().toISOString();
    
    const coupons = await database.all(`
      SELECT * FROM coupons 
      WHERE status = 'active' 
        AND distribution_type = 'public'
        AND (start_time IS NULL OR start_time <= ?)
        AND (end_time IS NULL OR end_time >= ?)
        AND receive_count < total_count
      ORDER BY created_at DESC
    `, [now, now]);

    res.json({
      success: true,
      data: coupons
    });
  } catch (error) {
    console.error('获取可领取优惠券失败:', error);
    res.status(500).json({ success: false, message: '获取可领取优惠券失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await database.get(
      `SELECT * FROM coupons WHERE id = ?`,
      [id]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: '优惠券不存在' });
    }

    res.json({ success: true, data: coupon });
  } catch (error) {
    console.error('获取优惠券详情失败:', error);
    res.status(500).json({ success: false, message: '获取优惠券详情失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      name,
      type = 'full_reduction',
      discount_value,
      min_amount = 0,
      start_time,
      end_time,
      total_count,
      per_user_limit = 1,
      distribution_type = 'public',
      status = 'active',
      description
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: '优惠券名称为必填项' });
    }

    if (discount_value === undefined || discount_value === null) {
      return res.status(400).json({ success: false, message: '折扣值为必填项' });
    }

    if (type === 'discount' && (discount_value <= 0 || discount_value > 10)) {
      return res.status(400).json({ success: false, message: '折扣券的折扣值必须在 0.1-10 之间' });
    }

    if (total_count === undefined || total_count < 0) {
      return res.status(400).json({ success: false, message: '发放数量为必填项且不能为负数' });
    }

    const result = await database.run(
      `INSERT INTO coupons (
        name, type, discount_value, min_amount, start_time, end_time,
        total_count, used_count, receive_count, per_user_limit,
        distribution_type, status, description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`,
      [
        name, type, discount_value, min_amount, start_time, end_time,
        total_count, per_user_limit, distribution_type, status, description
      ]
    );

    res.json({ 
      success: true, 
      message: '优惠券创建成功', 
      data: { id: result.lastID } 
    });
  } catch (error) {
    console.error('创建优惠券失败:', error);
    res.status(500).json({ success: false, message: '创建优惠券失败' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      type,
      discount_value,
      min_amount,
      start_time,
      end_time,
      total_count,
      per_user_limit,
      distribution_type,
      status,
      description
    } = req.body;

    const coupon = await database.get(
      `SELECT * FROM coupons WHERE id = ?`,
      [id]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: '优惠券不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (name !== undefined) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (type !== undefined) {
      updateFields.push('type = ?');
      updateValues.push(type);
    }
    if (discount_value !== undefined) {
      if (type === 'discount' && (discount_value <= 0 || discount_value > 10)) {
        return res.status(400).json({ success: false, message: '折扣券的折扣值必须在 0.1-10 之间' });
      }
      updateFields.push('discount_value = ?');
      updateValues.push(discount_value);
    }
    if (min_amount !== undefined) {
      updateFields.push('min_amount = ?');
      updateValues.push(min_amount);
    }
    if (start_time !== undefined) {
      updateFields.push('start_time = ?');
      updateValues.push(start_time);
    }
    if (end_time !== undefined) {
      updateFields.push('end_time = ?');
      updateValues.push(end_time);
    }
    if (total_count !== undefined) {
      if (total_count < coupon.receive_count) {
        return res.status(400).json({ success: false, message: '发放数量不能小于已领取数量' });
      }
      updateFields.push('total_count = ?');
      updateValues.push(total_count);
    }
    if (per_user_limit !== undefined) {
      updateFields.push('per_user_limit = ?');
      updateValues.push(per_user_limit);
    }
    if (distribution_type !== undefined) {
      updateFields.push('distribution_type = ?');
      updateValues.push(distribution_type);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description);
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE coupons SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    res.json({ success: true, message: '优惠券更新成功' });
  } catch (error) {
    console.error('更新优惠券失败:', error);
    res.status(500).json({ success: false, message: '更新优惠券失败' });
  }
});

router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const coupon = await database.get(
      `SELECT * FROM coupons WHERE id = ?`,
      [id]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: '优惠券不存在' });
    }

    await database.run(
      `UPDATE coupons SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [status, id]
    );

    res.json({ success: true, message: '优惠券状态更新成功' });
  } catch (error) {
    console.error('更新优惠券状态失败:', error);
    res.status(500).json({ success: false, message: '更新优惠券状态失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await database.get(
      `SELECT * FROM coupons WHERE id = ?`,
      [id]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: '优惠券不存在' });
    }

    if (coupon.receive_count > 0) {
      return res.status(400).json({ success: false, message: '已有用户领取的优惠券不能删除' });
    }

    await database.run(
      `DELETE FROM coupons WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: '优惠券删除成功' });
  } catch (error) {
    console.error('删除优惠券失败:', error);
    res.status(500).json({ success: false, message: '删除优惠券失败' });
  }
});

router.post('/:id/receive', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, user_name, user_phone } = req.body;

    if (!user_id) {
      return res.status(400).json({ success: false, message: '用户ID为必填项' });
    }

    const now = new Date().toISOString();

    const coupon = await database.get(
      `SELECT * FROM coupons WHERE id = ?`,
      [id]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: '优惠券不存在' });
    }

    if (coupon.status !== 'active') {
      return res.status(400).json({ success: false, message: '优惠券已停用' });
    }

    if (coupon.start_time && coupon.start_time > now) {
      return res.status(400).json({ success: false, message: '优惠券还未开始发放' });
    }

    if (coupon.end_time && coupon.end_time < now) {
      return res.status(400).json({ success: false, message: '优惠券已过期' });
    }

    if (coupon.receive_count >= coupon.total_count) {
      return res.status(400).json({ success: false, message: '优惠券已被领完' });
    }

    const userCouponCount = await database.get(
      `SELECT COUNT(*) as count FROM user_coupons WHERE coupon_id = ? AND user_id = ?`,
      [id, user_id]
    );

    if (userCouponCount.count >= coupon.per_user_limit) {
      return res.status(400).json({ success: false, message: `您已达到领取上限（每人限领${coupon.per_user_limit}张）` });
    }

    await database.run(
      `INSERT INTO user_coupons (coupon_id, user_id, user_name, user_phone, status) VALUES (?, ?, ?, ?, 'unused')`,
      [id, user_id, user_name || null, user_phone || null]
    );

    await database.run(
      `UPDATE coupons SET receive_count = receive_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: '领取成功' });
  } catch (error) {
    console.error('领取优惠券失败:', error);
    res.status(500).json({ success: false, message: '领取优惠券失败' });
  }
});

router.post('/:id/distribute', async (req, res) => {
  try {
    const { id } = req.params;
    const { users } = req.body;

    if (!users || !Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ success: false, message: '请提供要发放的用户列表' });
    }

    const coupon = await database.get(
      `SELECT * FROM coupons WHERE id = ?`,
      [id]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: '优惠券不存在' });
    }

    if (coupon.status !== 'active') {
      return res.status(400).json({ success: false, message: '优惠券已停用' });
    }

    const remaining = coupon.total_count - coupon.receive_count;
    if (users.length > remaining) {
      return res.status(400).json({ success: false, message: `优惠券库存不足，剩余${remaining}张` });
    }

    const stmt = database.db.prepare(
      `INSERT INTO user_coupons (coupon_id, user_id, user_name, user_phone, status) VALUES (?, ?, ?, ?, 'unused')`
    );

    let successCount = 0;
    let failedCount = 0;
    const errors = [];

    for (const user of users) {
      try {
        if (!user.user_id) {
          failedCount++;
          errors.push(`用户 ${user.user_name || '未知'} 缺少用户ID`);
          continue;
        }

        const existingUser = await database.get(
          `SELECT id, nickname, phone FROM users WHERE id = ?`,
          [user.user_id]
        );

        if (!existingUser) {
          failedCount++;
          errors.push(`用户 ${user.user_name || user.user_id} 不存在，请先在用户管理中添加该用户`);
          continue;
        }

        const userCouponCount = await database.get(
          `SELECT COUNT(*) as count FROM user_coupons WHERE coupon_id = ? AND user_id = ?`,
          [id, user.user_id]
        );

        if (userCouponCount.count >= coupon.per_user_limit) {
          failedCount++;
          errors.push(`用户 ${existingUser.nickname || existingUser.phone || user.user_id} 已达到领取上限`);
          continue;
        }

        stmt.run(id, user.user_id, existingUser.nickname, existingUser.phone);
        successCount++;
      } catch (err) {
        failedCount++;
        errors.push(`用户 ${user.user_name || user.user_id} 发放失败: ${err.message}`);
      }
    }

    stmt.finalize();

    if (successCount > 0) {
      await database.run(
        `UPDATE coupons SET receive_count = receive_count + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [successCount, id]
      );
    }

    res.json({ 
      success: true, 
      message: `发放完成：成功${successCount}张，失败${failedCount}张`,
      data: { successCount, failedCount, errors }
    });
  } catch (error) {
    console.error('发放优惠券失败:', error);
    res.status(500).json({ success: false, message: '发放优惠券失败' });
  }
});

router.get('/:id/user-coupons', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, page = 1, pageSize = 10 } = req.query;

    const coupon = await database.get(
      `SELECT * FROM coupons WHERE id = ?`,
      [id]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: '优惠券不存在' });
    }

    let sql = `SELECT * FROM user_coupons WHERE coupon_id = ?`;
    let params = [id];
    let countSql = `SELECT COUNT(*) as total FROM user_coupons WHERE coupon_id = ?`;
    let countParams = [id];

    if (status) {
      sql += ` AND status = ?`;
      countSql += ` AND status = ?`;
      params.push(status);
      countParams.push(status);
    }

    sql += ` ORDER BY received_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const userCoupons = await database.all(sql, params);

    res.json({
      success: true,
      data: {
        coupon,
        userCoupons,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('获取用户优惠券列表失败:', error);
    res.status(500).json({ success: false, message: '获取用户优惠券列表失败' });
  }
});

router.get('/user/:user_id/list', async (req, res) => {
  try {
    const { user_id } = req.params;
    const { status } = req.query;

    let sql = `
      SELECT uc.*, c.name, c.type, c.discount_value, c.min_amount, c.start_time, c.end_time, c.description
      FROM user_coupons uc
      LEFT JOIN coupons c ON uc.coupon_id = c.id
      WHERE uc.user_id = ?
    `;
    let params = [user_id];

    if (status) {
      sql += ` AND uc.status = ?`;
      params.push(status);
    }

    sql += ` ORDER BY uc.received_at DESC`;

    const userCoupons = await database.all(sql, params);

    res.json({ success: true, data: userCoupons });
  } catch (error) {
    console.error('获取用户优惠券失败:', error);
    res.status(500).json({ success: false, message: '获取用户优惠券失败' });
  }
});

module.exports = router;
