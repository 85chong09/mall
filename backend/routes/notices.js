const express = require('express');
const router = express.Router();
const database = require('../database');

router.get('/', async (req, res) => {
  try {
    const { 
      type, 
      is_active,
      page = 1, 
      pageSize = 10 
    } = req.query;
    
    let sql = `SELECT * FROM notices WHERE 1=1`;
    let params = [];
    let countSql = `SELECT COUNT(*) as total FROM notices WHERE 1=1`;
    let countParams = [];

    if (type) {
      sql += ` AND type = ?`;
      countSql += ` AND type = ?`;
      params.push(type);
      countParams.push(type);
    }

    if (is_active !== undefined && is_active !== null && is_active !== '') {
      sql += ` AND is_active = ?`;
      countSql += ` AND is_active = ?`;
      params.push(parseInt(is_active));
      countParams.push(parseInt(is_active));
    }

    sql += ` ORDER BY sort_order ASC, created_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const notices = await database.all(sql, params);

    res.json({
      success: true,
      data: {
        notices,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('获取通知列表失败:', error);
    res.status(500).json({ success: false, message: '获取通知列表失败' });
  }
});

router.get('/active', async (req, res) => {
  try {
    const { type } = req.query;
    
    let sql = `SELECT * FROM notices WHERE is_active = 1`;
    let params = [];

    if (type) {
      sql += ` AND type = ?`;
      params.push(type);
    }

    sql += ` ORDER BY sort_order ASC, created_at DESC`;

    const notices = await database.all(sql, params);

    res.json({
      success: true,
      data: notices
    });
  } catch (error) {
    console.error('获取活跃通知失败:', error);
    res.status(500).json({ success: false, message: '获取活跃通知失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const notice = await database.get(
      `SELECT * FROM notices WHERE id = ?`,
      [id]
    );

    if (!notice) {
      return res.status(404).json({ success: false, message: '通知不存在' });
    }

    res.json({ success: true, data: notice });
  } catch (error) {
    console.error('获取通知详情失败:', error);
    res.status(500).json({ success: false, message: '获取通知详情失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      type = 'system_notice',
      title,
      content = '',
      is_active = 1,
      sort_order = 0
    } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: '标题为必填项' });
    }

    const result = await database.run(
      `INSERT INTO notices (
        type, title, content, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?)`,
      [type, title, content, is_active, sort_order]
    );

    res.json({ 
      success: true, 
      message: '通知创建成功', 
      data: { id: result.lastID } 
    });
  } catch (error) {
    console.error('创建通知失败:', error);
    res.status(500).json({ success: false, message: '创建通知失败' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      type,
      title,
      content,
      is_active,
      sort_order
    } = req.body;

    const notice = await database.get(
      `SELECT * FROM notices WHERE id = ?`,
      [id]
    );

    if (!notice) {
      return res.status(404).json({ success: false, message: '通知不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (type !== undefined) {
      updateFields.push('type = ?');
      updateValues.push(type);
    }
    if (title !== undefined) {
      updateFields.push('title = ?');
      updateValues.push(title);
    }
    if (content !== undefined) {
      updateFields.push('content = ?');
      updateValues.push(content);
    }
    if (is_active !== undefined) {
      updateFields.push('is_active = ?');
      updateValues.push(is_active);
    }
    if (sort_order !== undefined) {
      updateFields.push('sort_order = ?');
      updateValues.push(sort_order);
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE notices SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    res.json({ success: true, message: '通知更新成功' });
  } catch (error) {
    console.error('更新通知失败:', error);
    res.status(500).json({ success: false, message: '更新通知失败' });
  }
});

router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    const notice = await database.get(
      `SELECT * FROM notices WHERE id = ?`,
      [id]
    );

    if (!notice) {
      return res.status(404).json({ success: false, message: '通知不存在' });
    }

    await database.run(
      `UPDATE notices SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [is_active, id]
    );

    res.json({ success: true, message: '通知状态更新成功' });
  } catch (error) {
    console.error('更新通知状态失败:', error);
    res.status(500).json({ success: false, message: '更新通知状态失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const notice = await database.get(
      `SELECT * FROM notices WHERE id = ?`,
      [id]
    );

    if (!notice) {
      return res.status(404).json({ success: false, message: '通知不存在' });
    }

    await database.run(
      `DELETE FROM notices WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: '通知删除成功' });
  } catch (error) {
    console.error('删除通知失败:', error);
    res.status(500).json({ success: false, message: '删除通知失败' });
  }
});

module.exports = router;
