// 商家注册云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 商家注册申请处理
 * @param {Object} event - 包含商家注册信息的事件对象
 * @returns {Object} 注册结果
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const {
      companyName,
      contactName,
      phone,
      email,
      businessLicense,
      address,
      description,
      licenseImages,
      idCardImages
    } = event

    // 验证必填字段
    if (!companyName || !contactName || !phone || !email || !businessLicense || !address) {
      return {
        success: false,
        message: '请填写所有必填信息'
      }
    }

    // 验证图片上传
    if (!licenseImages || licenseImages.length === 0) {
      return {
        success: false,
        message: '请上传营业执照图片'
      }
    }

    if (!idCardImages || idCardImages.length === 0) {
      return {
        success: false,
        message: '请上传身份证图片'
      }
    }

    // 检查是否已经提交过申请
    const existingApplication = await db.collection('merchant_applications')
      .where({
        openid: wxContext.OPENID,
        status: db.command.in(['pending', 'approved'])
      })
      .get()

    if (existingApplication.data.length > 0) {
      const application = existingApplication.data[0]
      if (application.status === 'pending') {
        return {
          success: false,
          message: '您已提交过申请，请等待审核结果'
        }
      } else if (application.status === 'approved') {
        return {
          success: false,
          message: '您已经是认证商家，无需重复申请'
        }
      }
    }

    // 检查手机号是否已被使用
    const phoneCheck = await db.collection('merchant_applications')
      .where({
        phone: phone,
        status: db.command.in(['pending', 'approved'])
      })
      .get()

    if (phoneCheck.data.length > 0) {
      return {
        success: false,
        message: '该手机号已被使用'
      }
    }

    // 检查邮箱是否已被使用
    const emailCheck = await db.collection('merchant_applications')
      .where({
        email: email,
        status: db.command.in(['pending', 'approved'])
      })
      .get()

    if (emailCheck.data.length > 0) {
      return {
        success: false,
        message: '该邮箱已被使用'
      }
    }

    // 创建商家申请记录
    const applicationData = {
      openid: wxContext.OPENID,
      companyName,
      contactName,
      phone,
      email,
      businessLicense,
      address,
      description: description || '',
      licenseImages,
      idCardImages,
      status: 'pending', // pending: 待审核, approved: 已通过, rejected: 已拒绝
      submitTime: new Date(),
      reviewTime: null,
      reviewComment: '',
      reviewerId: null
    }

    const result = await db.collection('merchant_applications').add({
      data: applicationData
    })

    if (result._id) {
      return {
        success: true,
        message: '申请提交成功，请等待审核',
        applicationId: result._id
      }
    } else {
      return {
        success: false,
        message: '申请提交失败，请重试'
      }
    }

  } catch (error) {
    console.error('商家注册申请失败:', error)
    return {
      success: false,
      message: '系统错误，请稍后重试'
    }
  }
}