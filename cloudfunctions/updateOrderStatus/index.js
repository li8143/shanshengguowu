const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 更新订单状态云函数
 * 支持订单状态流转管理
 */
exports.main = async (event, context) => {
  const { orderId, status, remark } = event
  
  try {
    // 数据验证
    if (!orderId || !status) {
      return {
        success: false,
        error: '订单ID和状态不能为空'
      }
    }
    
    const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']
    if (!validStatuses.includes(status)) {
      return {
        success: false,
        error: '无效的订单状态'
      }
    }
    
    // 更新订单状态
    const updateData = {
      status,
      updateTime: new Date()
    }
    
    if (remark) {
      updateData.statusRemark = remark
    }
    
    const result = await db.collection('orders')
      .doc(orderId)
      .update({
        data: updateData
      })
    
    return {
      success: true,
      data: {
        updated: result.stats.updated
      }
    }
  } catch (error) {
    console.error('更新订单状态失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}