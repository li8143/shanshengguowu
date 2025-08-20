// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV // 使用当前云环境
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const { type, data } = event
    
    switch (type) {
      case 'getUserInfo':
        // 获取用户信息
        return {
          success: true,
          data: {
            openid: wxContext.OPENID,
            appid: wxContext.APPID,
            unionid: wxContext.UNIONID
          }
        }
        
      case 'phoneLogin':
        // 手机号登录
        const { phone, code } = data
        // 这里应该验证验证码
        const userResult = await db.collection('users').where({
          phone: phone
        }).get()
        
        if (userResult.data.length === 0) {
          // 新用户注册
          const newUser = await db.collection('users').add({
            data: {
              phone: phone,
              openid: wxContext.OPENID,
              createTime: new Date(),
              lastLoginTime: new Date()
            }
          })
          return {
            success: true,
            data: {
              userId: newUser._id,
              isNewUser: true
            }
          }
        } else {
          // 老用户登录
          await db.collection('users').doc(userResult.data[0]._id).update({
            data: {
              lastLoginTime: new Date()
            }
          })
          return {
            success: true,
            data: {
              userId: userResult.data[0]._id,
              isNewUser: false
            }
          }
        }
        
      case 'wechatLogin':
        // 微信登录
        const { userInfo } = data
        const wechatUserResult = await db.collection('users').where({
          openid: wxContext.OPENID
        }).get()
        
        if (wechatUserResult.data.length === 0) {
          // 新用户注册
          const newWechatUser = await db.collection('users').add({
            data: {
              openid: wxContext.OPENID,
              nickName: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl,
              gender: userInfo.gender,
              city: userInfo.city,
              province: userInfo.province,
              country: userInfo.country,
              createTime: new Date(),
              lastLoginTime: new Date()
            }
          })
          return {
            success: true,
            userInfo: {
              userId: newWechatUser._id,
              openid: wxContext.OPENID,
              nickName: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl,
              isNewUser: true
            }
          }
        } else {
          // 老用户登录
          const existingUser = wechatUserResult.data[0]
          await db.collection('users').doc(existingUser._id).update({
            data: {
              lastLoginTime: new Date(),
              nickName: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl
            }
          })
          return {
            success: true,
            userInfo: {
              userId: existingUser._id,
              openid: wxContext.OPENID,
              nickName: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl,
              isNewUser: false
            }
          }
        }
        
      default:
        return {
          success: false,
          message: '未知操作类型'
        }
    }
  } catch (error) {
    console.error('登录云函数错误:', error)
    return {
      success: false,
      message: error.message
    }
  }
}