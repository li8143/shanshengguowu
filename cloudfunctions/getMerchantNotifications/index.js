// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 获取商家通知数量（单商家版本）
 */
exports.main = async (event, context) => {
  try {
    const { unreadOnly } = event
    
    // 获取通知数量
    const count = await getNotificationCount(unreadOnly)
    
    return {
      success: true,
      count: count
    }
  } catch (error) {
    console.error('获取通知数量失败:', error)
    return {
      success: false,
      message: '获取通知数量失败',
      error: error.message
    }
  }
}

/**
 * 获取通知数量
 */
async function getNotificationCount(unreadOnly = true) {
  try {
    const whereCondition = {}
    
    // 如果只查询未读通知
    if (unreadOnly) {
      whereCondition.status = 'unread'
    }
    
    const result = await db.collection('notifications')
      .where(whereCondition)
      .count()
    
    return result.total
  } catch (error) {
    throw error
  }
}