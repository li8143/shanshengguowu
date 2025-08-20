// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 获取商家待处理事项（单商家版本）
 */
exports.main = async (event, context) => {
  try {
    // 获取各类待处理事项
    const pendingItems = await getPendingItems()
    
    return {
      success: true,
      data: pendingItems
    }
  } catch (error) {
    console.error('获取待处理事项失败:', error)
    return {
      success: false,
      message: '获取待处理事项失败',
      error: error.message
    }
  }
}

/**
 * 获取待处理事项列表
 */
async function getPendingItems() {
  try {
    const pendingItems = []
    
    // 1. 待处理订单
    const pendingOrders = await db.collection('orders')
      .where({
        status: _.in(['pending', 'paid', 'processing'])
      })
      .count()
    
    if (pendingOrders.total > 0) {
      pendingItems.push({
        type: 'order',
        title: '待处理订单',
        count: pendingOrders.total,
        icon: 'order',
        color: '#ff6b6b',
        action: 'viewOrders'
      })
    }
    
    // 2. 库存不足商品
    const lowStockProducts = await db.collection('products')
      .where({
        status: 'active',
        stock: _.lt(10)
      })
      .count()
    
    if (lowStockProducts.total > 0) {
      pendingItems.push({
        type: 'stock',
        title: '库存不足',
        count: lowStockProducts.total,
        icon: 'warning',
        color: '#ffa726',
        action: 'viewProducts'
      })
    }
    
    // 3. 待发货订单
    const toShipOrders = await db.collection('orders')
      .where({
        status: 'paid'
      })
      .count()
    
    if (toShipOrders.total > 0) {
      pendingItems.push({
        type: 'ship',
        title: '待发货',
        count: toShipOrders.total,
        icon: 'truck',
        color: '#42a5f5',
        action: 'viewShipping'
      })
    }
    
    // 4. 退款申请
    const refundRequests = await db.collection('refunds')
      .where({
        status: 'pending'
      })
      .count()
    
    if (refundRequests.total > 0) {
      pendingItems.push({
        type: 'refund',
        title: '退款申请',
        count: refundRequests.total,
        icon: 'refund',
        color: '#ef5350',
        action: 'viewRefunds'
      })
    }
    
    // 5. 客户咨询
    const customerInquiries = await db.collection('inquiries')
      .where({
        status: 'unread'
      })
      .count()
    
    if (customerInquiries.total > 0) {
      pendingItems.push({
        type: 'inquiry',
        title: '客户咨询',
        count: customerInquiries.total,
        icon: 'message',
        color: '#66bb6a',
        action: 'viewInquiries'
      })
    }
    
    // 6. 商品审核
    const pendingProducts = await db.collection('products')
      .where({
        status: 'pending'
      })
      .count()
    
    if (pendingProducts.total > 0) {
      pendingItems.push({
        type: 'review',
        title: '商品审核',
        count: pendingProducts.total,
        icon: 'review',
        color: '#ab47bc',
        action: 'viewReview'
      })
    }
    
    return pendingItems
  } catch (error) {
    throw error
  }
}