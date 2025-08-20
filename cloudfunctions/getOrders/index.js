const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 获取订单列表云函数（单商家版本）
 * 支持按用户、状态等条件查询订单
 */
exports.main = async (event, context) => {
  const { userOpenId, status, page = 1, limit = 10, isAdmin = false } = event
  
  try {
    // 构建查询条件
    let query = {}
    
    // 如果不是管理员查看，则只能查看自己的订单
    if (!isAdmin && userOpenId) {
      query.userOpenId = userOpenId
    }
    
    if (status) {
      query.status = status
    }
    
    // 分页查询
    const skip = (page - 1) * limit
    
    const result = await db.collection('orders')
      .where(query)
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(limit)
      .get()
    
    // 获取总数
    const countResult = await db.collection('orders')
      .where(query)
      .count()
    
    return {
      success: true,
      data: {
        orders: result.data,
        total: countResult.total,
        page,
        limit,
        totalPages: Math.ceil(countResult.total / limit)
      }
    }
  } catch (error) {
    console.error('获取订单列表失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}