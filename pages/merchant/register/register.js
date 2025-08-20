// pages/merchant/register/register.js
const app = getApp()

Page({
  data: {
    formData: {
      companyName: '',
      contactName: '',
      phone: '',
      email: '',
      businessLicense: '',
      address: '',
      description: ''
    },
    licenseImages: [],
    idCardImages: [],
    loading: false,
    canSubmit: false
  },

  /**
   * 页面加载时的权限检查
   */
  onLoad() {
    // 注册页面通常不需要登录权限，但可以检查是否已经是商家
    // 如果已经是登录的商家，可以提示或跳转
    this.checkExistingMerchant()
    this.checkFormValid()
  },

  /**
   * 检查是否已经是商家
   */
  checkExistingMerchant() {
    const role = wx.getStorageSync('role')
    const merchantInfo = wx.getStorageSync('merchantInfo')
    
    if (role === 'merchant' && merchantInfo) {
      wx.showModal({
        title: '提示',
        content: '您已经是认证商家，是否前往商家后台？',
        confirmText: '去后台',
        cancelText: '继续注册',
        success: (res) => {
          if (res.confirm) {
            wx.reLaunch({
              url: '/pages/merchant/dashboard/dashboard'
            })
          }
        }
      })
    }
  },

  /**
   * 表单输入处理
   */
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    const { value } = e.detail
    
    this.setData({
      [`formData.${field}`]: value
    })
    
    this.checkFormValid()
  },

  /**
   * 检查表单有效性
   */
  checkFormValid() {
    const { formData, licenseImages, idCardImages } = this.data
    const required = ['companyName', 'contactName', 'phone', 'email', 'businessLicense', 'address']
    
    const isValid = required.every(field => formData[field].trim()) &&
                   licenseImages.length > 0 &&
                   idCardImages.length > 0
    
    this.setData({ canSubmit: isValid })
  },

  /**
   * 上传营业执照
   */
  onUploadLicense() {
    wx.chooseImage({
      count: 3,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.uploadImages(res.tempFilePaths, 'license')
      }
    })
  },

  /**
   * 上传身份证
   */
  onUploadIdCard() {
    wx.chooseImage({
      count: 2,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.uploadImages(res.tempFilePaths, 'idcard')
      }
    })
  },

  /**
   * 上传图片到云存储
   */
  async uploadImages(filePaths, type) {
    wx.showLoading({ title: '上传中...' })
    
    try {
      const uploadPromises = filePaths.map(filePath => {
        const cloudPath = `merchant/${type}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`
        return wx.cloud.uploadFile({
          cloudPath,
          filePath
        })
      })
      
      const results = await Promise.all(uploadPromises)
      const imageUrls = results.map(result => result.fileID)
      
      if (type === 'license') {
        this.setData({
          licenseImages: [...this.data.licenseImages, ...imageUrls]
        })
      } else {
        this.setData({
          idCardImages: [...this.data.idCardImages, ...imageUrls]
        })
      }
      
      this.checkFormValid()
      wx.hideLoading()
      wx.showToast({ title: '上传成功', icon: 'success' })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '上传失败', icon: 'none' })
      console.error('上传失败:', error)
    }
  },

  /**
   * 删除图片
   */
  onDeleteImage(e) {
    const { type, index } = e.currentTarget.dataset
    
    if (type === 'license') {
      const licenseImages = [...this.data.licenseImages]
      licenseImages.splice(index, 1)
      this.setData({ licenseImages })
    } else {
      const idCardImages = [...this.data.idCardImages]
      idCardImages.splice(index, 1)
      this.setData({ idCardImages })
    }
    
    this.checkFormValid()
  },

  /**
   * 提交注册申请
   */
  async onSubmit() {
    if (!this.data.canSubmit || this.data.loading) {
      return
    }
    
    this.setData({ loading: true })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'merchantRegister',
        data: {
          ...this.data.formData,
          licenseImages: this.data.licenseImages,
          idCardImages: this.data.idCardImages
        }
      })
      
      if (result.result.success) {
        wx.showModal({
          title: '提交成功',
          content: '您的商家注册申请已提交，我们将在3-5个工作日内完成审核，请耐心等待。',
          showCancel: false,
          success: () => {
            wx.navigateBack()
          }
        })
      } else {
        wx.showToast({
          title: result.result.message || '提交失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('提交失败:', error)
      wx.showToast({
        title: '提交失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  }
})