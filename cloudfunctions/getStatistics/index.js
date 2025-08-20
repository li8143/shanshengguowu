const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 获取统计数据云函数（单商家版本）
 * 提供各种业务统计数据
 */
exports.main = async (event, context) => {
  const { type, startDate, endDate } = event
  
  try {
    switch (type) {
      case 'dashboard':
        // 仪表板统计（无需商家ID）
        
        // 商品总数
        const productCount = await db.collection('products').count()
        
        // 订单总数
        const orderCount = await db.collection('orders').count()
        
        // 今日订单
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const todayOrderCount = await db.collection('orders')
          .where({
            createTime: _.gte(today)
          })
          .count()
        
        // 总销售额
        const salesResult = await db.collection('orders')
          .where({
            status: _.in(['delivered', 'confirmed'])
          })
          .get()
        
        const totalSales = salesResult.data.reduce((sum, order) => sum + order.totalAmount, 0)
        
        // 待处理订单
        const pendingOrderCount = await db.collection('orders')
          .where({
            status: 'pending'
          })
          .count()
        
        return {
          success: true,
          data: {
            productCount: productCount.total,
            orderCount: orderCount.total,
            todayOrderCount: todayOrderCount.total,
            pendingOrderCount: pendingOrderCount.total,
            totalSales
          }
        }
        
      case 'sales':
        // 销售统计
        let dateQuery = {}
        if (startDate && endDate) {
          dateQuery.createTime = _.and(_.gte(new Date(startDate)), _.lte(new Date(endDate)))
        }
        
        const salesData = await db.collection('orders')
          .where({
            status: _.in(['delivered', 'confirmed']),
            ...dateQuery
          })
          .get()
        
        // 按日期分组统计
        const dailySales = {}
        salesData.data.forEach(order => {
          const date = order.createTime.toISOString().split('T')[0]
          if (!dailySales[date]) {
            dailySales[date] = { count: 0, amount: 0 }
          }
          dailySales[date].count++
          dailySales[date].amount += order.totalAmount
        })
        
        return {
          success: true,
          data: {
            dailySales,
            totalOrders: salesData.data.length,
            totalAmount: salesData.data.reduce((sum, order) => sum + order.totalAmount, 0)
          }
        }
        
      default:
        return {
          success: false,
          error: '不支持的统计类型'
        }
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}