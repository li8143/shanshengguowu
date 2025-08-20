const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 更新用户信息云函数
 * 更新用户基本信息
 */
exports.main = async (event, context) => {
  const { nickName, avatarUrl, phone, gender } = event
  const wxContext = cloud.getWXContext()
  const openId = wxContext.OPENID
  
  try {
    // 构建更新数据
    const updateData = {
      updateTime: new Date()
    }
    
    if (nickName) updateData.nickName = nickName
    if (avatarUrl) updateData.avatarUrl = avatarUrl
    if (phone) updateData.phone = phone
    if (gender !== undefined) updateData.gender = gender
    
    // 更新用户信息
    const result = await db.collection('users')
      .where({
        openId
      })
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
    console.error('更新用户信息失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}