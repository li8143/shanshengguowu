// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 获取商家仪表板数据（单商家版本）
 */
exports.main = async (event, context) => {
  try {
    const { type } = event
    
    // 获取今日数据
    if (type === 'today') {
      return await getTodayData()
    }
    
    return {
      success: false,
      message: '未知的数据类型'
    }
  } catch (error) {
    console.error('获取仪表板数据失败:', error)
    return {
      success: false,
      message: '获取数据失败',
      error: error.message
    }
  }
}

/**
 * 获取今日数据统计
 */
async function getTodayData() {
  try {
    const today = new Date()
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000)
    
    // 并行查询各项数据
    const [orderStats, productStats, customerStats] = await Promise.all([
      // 今日订单统计
      getOrderStats(todayStart, todayEnd),
      // 商品统计
      getProductStats(),
      // 客户统计
      getCustomerStats(todayStart, todayEnd)
    ])
    
    return {
      success: true,
      data: {
        orderCount: orderStats.count,
        orderTrend: orderStats.trend,
        salesAmount: orderStats.amount.toFixed(2),
        salesTrend: orderStats.amountTrend,
        productCount: productStats.total,
        lowStockCount: productStats.lowStock,
        customerCount: customerStats.count,
        customerTrend: customerStats.trend
      }
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取订单统计
 */
async function getOrderStats(todayStart, todayEnd) {
  try {
    // 今日订单
    const todayOrders = await db.collection('orders')
      .where({
        createTime: _.gte(todayStart).and(_.lt(todayEnd))
      })
      .get()
    
    // 昨日订单（用于计算趋势）
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000)
    const yesterdayOrders = await db.collection('orders')
      .where({
        createTime: _.gte(yesterdayStart).and(_.lt(todayStart))
      })
      .get()
    
    // 计算销售额
    const todayAmount = todayOrders.data.reduce((sum, order) => sum + (order.totalAmount || 0), 0)
    const yesterdayAmount = yesterdayOrders.data.reduce((sum, order) => sum + (order.totalAmount || 0), 0)
    
    // 计算趋势
    const orderTrend = yesterdayOrders.data.length === 0 ? 100 : 
      Math.round(((todayOrders.data.length - yesterdayOrders.data.length) / yesterdayOrders.data.length) * 100)
    
    const amountTrend = yesterdayAmount === 0 ? 100 : 
      Math.round(((todayAmount - yesterdayAmount) / yesterdayAmount) * 100)
    
    return {
      count: todayOrders.data.length,
      trend: orderTrend,
      amount: todayAmount,
      amountTrend: amountTrend
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取商品统计
 */
async function getProductStats() {
  try {
    const products = await db.collection('products')
      .where({
        status: 'active'
      })
      .get()
    
    // 统计库存不足的商品（库存小于10）
    const lowStockCount = products.data.filter(product => (product.stock || 0) < 10).length
    
    return {
      total: products.data.length,
      lowStock: lowStockCount
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取客户统计
 */
async function getCustomerStats(todayStart, todayEnd) {
  try {
    // 今日新客户（首次下单的客户）
    const todayNewCustomers = await db.collection('orders')
      .where({
        createTime: _.gte(todayStart).and(_.lt(todayEnd))
      })
      .field({
        userId: true
      })
      .get()
    
    // 去重获取唯一客户
    const uniqueCustomers = [...new Set(todayNewCustomers.data.map(order => order.userId))]
    
    // 昨日客户数（用于计算趋势）
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000)
    const yesterdayCustomers = await db.collection('orders')
      .where({
        createTime: _.gte(yesterdayStart).and(_.lt(todayStart))
      })
      .field({
        userId: true
      })
      .get()
    
    const yesterdayUniqueCustomers = [...new Set(yesterdayCustomers.data.map(order => order.userId))]
    
    // 计算趋势
    const trend = yesterdayUniqueCustomers.length === 0 ? 100 : 
      Math.round(((uniqueCustomers.length - yesterdayUniqueCustomers.length) / yesterdayUniqueCustomers.length) * 100)
    
    return {
      count: uniqueCustomers.length,
      trend: trend
    }
  } catch (error) {
    throw error
  }
}