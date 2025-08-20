// 云函数入口文件
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 商家认证相关云函数
 */
exports.main = async (event, context) => {
  const { action } = event
  
  switch (action) {
    case 'login':
      return await merchantLogin(event)
    case 'verifyToken':
      return await verifyMerchantToken(event)
    case 'getApplicationStatus':
      return await getApplicationStatus(event)
    default:
      return {
        success: false,
        message: '未知操作'
      }
  }
}

/**
 * 商家登录
 */
async function merchantLogin(event) {
  try {
    const { username, password } = event
    
    if (!username || !password) {
      return {
        success: false,
        message: '请输入用户名和密码'
      }
    }
    
    // 查找商家账户
    const merchantResult = await db.collection('merchants').where({
      username: username,
      status: 'active'
    }).get()
    
    if (merchantResult.data.length === 0) {
      return {
        success: false,
        message: '商家账户不存在或已被禁用'
      }
    }
    
    const merchant = merchantResult.data[0]
    
    // 验证密码（这里应该使用加密后的密码比较）
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex')
    if (merchant.password !== hashedPassword) {
      return {
        success: false,
        message: '密码错误'
      }
    }
    
    // 生成token
    const token = generateToken(merchant._id)
    
    // 更新最后登录时间
    await db.collection('merchants').doc(merchant._id).update({
      data: {
        lastLoginTime: new Date(),
        token: token
      }
    })
    
    return {
      success: true,
      data: {
        merchantId: merchant._id,
        companyName: merchant.companyName,
        contactName: merchant.contactName,
        username: merchant.username,
        token: token
      }
    }
    
  } catch (error) {
    console.error('商家登录失败:', error)
    return {
      success: false,
      message: '登录失败，请稍后重试'
    }
  }
}

/**
 * 验证商家token
 */
async function verifyMerchantToken(event) {
  try {
    const { token } = event
    
    if (!token) {
      return {
        success: false,
        message: 'Token不能为空'
      }
    }
    
    // 查找token对应的商家
    const merchantResult = await db.collection('merchants').where({
      token: token,
      status: 'active'
    }).get()
    
    if (merchantResult.data.length === 0) {
      return {
        success: false,
        message: 'Token无效或已过期'
      }
    }
    
    const merchant = merchantResult.data[0]
    
    return {
      success: true,
      data: {
        merchantId: merchant._id,
        companyName: merchant.companyName,
        contactName: merchant.contactName,
        username: merchant.username
      }
    }
    
  } catch (error) {
    console.error('验证token失败:', error)
    return {
      success: false,
      message: '验证失败'
    }
  }
}

/**
 * 查询申请状态
 */
async function getApplicationStatus(event) {
  const wxContext = cloud.getWXContext()
  
  try {
    const applicationResult = await db.collection('merchant_applications').where({
      openid: wxContext.OPENID
    }).orderBy('createTime', 'desc').limit(1).get()
    
    if (applicationResult.data.length === 0) {
      return {
        success: true,
        data: {
          hasApplication: false
        }
      }
    }
    
    const application = applicationResult.data[0]
    
    return {
      success: true,
      data: {
        hasApplication: true,
        status: application.status,
        createTime: application.createTime,
        reviewTime: application.reviewTime,
        reviewReason: application.reviewReason,
        companyName: application.companyName
      }
    }
    
  } catch (error) {
    console.error('查询申请状态失败:', error)
    return {
      success: false,
      message: '查询失败'
    }
  }
}

/**
 * 生成token
 */
function generateToken(merchantId) {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substr(2, 9)
  return crypto.createHash('sha256').update(`${merchantId}_${timestamp}_${random}`).digest('hex')
}