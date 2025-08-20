// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 订单取消和库存恢复云函数
 * @param {Object} event - 事件参数
 * @param {string} event.orderId - 订单ID
 * @param {string} event.cancelReason - 取消原因
 * @param {string} event.operatorType - 操作者类型 (user/merchant/system)
 * @param {string} event.operatorId - 操作者ID
 */
exports.main = async (event, context) => {
  const { orderId, cancelReason = '用户取消', operatorType = 'user', operatorId } = event
  
  if (!orderId) {
    return {
      success: false,
      message: '订单ID不能为空'
    }
  }
  
  try {
    // 使用事务保证数据一致性
    const result = await db.runTransaction(async transaction => {
      // 1. 查询订单信息
      const orderResult = await transaction.collection('orders').doc(orderId).get()
      
      if (!orderResult.data) {
        throw new Error('订单不存在')
      }
      
      const order = orderResult.data
      
      // 检查订单状态是否可以取消
      if (!canCancelOrder(order.status)) {
        throw new Error(`订单状态为${order.status}，无法取消`)
      }
      
      // 2. 恢复商品库存
      const stockUpdatePromises = []
      
      for (const item of order.items) {
        const productId = item.productId
        const quantity = item.quantity
        
        // 查询当前商品信息
        const productResult = await transaction.collection('products').doc(productId).get()
        
        if (!productResult.data) {
          console.warn(`商品 ${productId} 不存在，跳过库存恢复`)
          continue
        }
        
        const currentStock = productResult.data.stock || 0
        const newStock = currentStock + quantity
        
        // 更新商品库存
        stockUpdatePromises.push(
          transaction.collection('products').doc(productId).update({
            data: {
              stock: newStock,
              updateTime: new Date()
            }
          })
        )
        
        console.log(`商品 ${productId} 库存恢复：${currentStock} + ${quantity} = ${newStock}`)
      }
      
      // 执行所有库存更新
      await Promise.all(stockUpdatePromises)
      
      // 3. 更新订单状态
      await transaction.collection('orders').doc(orderId).update({
        data: {
          status: 'cancelled',
          cancelTime: new Date(),
          cancelReason: cancelReason,
          operatorType: operatorType,
          operatorId: operatorId,
          updateTime: new Date()
        }
      })
      
      // 4. 记录操作日志
      await transaction.collection('order_logs').add({
        data: {
          orderId: orderId,
          action: 'cancel',
          operatorType: operatorType,
          operatorId: operatorId,
          reason: cancelReason,
          createTime: new Date(),
          details: {
            stockRecovered: order.items.map(item => ({
              productId: item.productId,
              quantity: item.quantity
            }))
          }
        }
      })
      
      return {
        orderId: orderId,
        cancelTime: new Date(),
        stockRecovered: order.items.length
      }
    })
    
    return {
      success: true,
      message: '订单取消成功，库存已恢复',
      data: result
    }
    
  } catch (error) {
    console.error('订单取消失败:', error)
    return {
      success: false,
      message: error.message || '订单取消失败'
    }
  }
}

/**
 * 检查订单状态是否可以取消
 * @param {string} status - 订单状态
 * @returns {boolean} 是否可以取消
 */
function canCancelOrder(status) {
  const cancellableStatuses = [
    'pending',    // 待支付
    'paid',       // 已支付
    'confirmed'   // 已确认
  ]
  
  return cancellableStatuses.includes(status)
}

/**
 * 获取订单状态中文描述
 * @param {string} status - 订单状态
 * @returns {string} 中文描述
 */
function getStatusText(status) {
  const statusMap = {
    'pending': '待支付',
    'paid': '已支付',
    'confirmed': '已确认',
    'shipped': '已发货',
    'delivered': '已送达',
    'completed': '已完成',
    'cancelled': '已取消',
    'refunded': '已退款'
  }
  
  return statusMap[status] || status
}