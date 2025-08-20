const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 获取用户信息云函数
 * 获取用户基本信息和统计数据
 */
exports.main = async (event, context) => {
  const { openId } = event
  const wxContext = cloud.getWXContext()
  const userOpenId = openId || wxContext.OPENID
  
  try {
    // 获取用户基本信息
    const userResult = await db.collection('users')
      .where({
        openId: userOpenId
      })
      .get()
    
    if (userResult.data.length === 0) {
      return {
        success: false,
        error: '用户不存在'
      }
    }
    
    const user = userResult.data[0]
    
    // 获取用户订单统计
    const orderStats = await db.collection('orders')
      .where({
        userOpenId
      })
      .count()
    
    // 获取用户收藏统计
    const favoriteStats = await db.collection('favorites')
      .where({
        userOpenId
      })
      .count()
    
    return {
      success: true,
      data: {
        user: {
          ...user,
          orderCount: orderStats.total,
          favoriteCount: favoriteStats.total
        }
      }
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}