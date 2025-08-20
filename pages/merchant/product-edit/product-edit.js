// pages/merchant/product-edit/product-edit.js
const app = getApp()

Page({
  /**
   * 页面的初始数据
   */
  data: {
    mode: 'add', // add: 新增, edit: 编辑
    productId: '',
    merchantInfo: {},
    loading: false,
    
    // 表单数据
    form: {
      name: '',
      description: '',
      price: '',
      originalPrice: '',
      stock: '',
      category: '',
      categoryName: '',
      images: [],
      status: 'active'
    },
    
    // 分类数据
    categories: [],
    showCategoryPicker: false,
    categorySearchKeyword: '',
    filteredCategories: [],
    
    // 图片上传
    maxImages: 9,
    uploadingCount: 0
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('商品编辑页面加载', options)
    
    // 检查商家权限
    if (!app.checkMerchantAuth()) {
      return
    }
    
    this.setData({
      merchantInfo: app.globalData.merchantInfo
    })
    
    // 判断是新增还是编辑
    if (options.id) {
      this.setData({
        mode: 'edit',
        productId: options.id
      })
      this.loadProduct(options.id)
    }
    
    this.loadCategories()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 检查权限
    if (!app.checkMerchantAuth()) {
      return
    }
  },

  /**
   * 加载商品数据（编辑模式）
   * @param {string} productId - 商品ID
   */
  async loadProduct(productId) {
    wx.showLoading({ title: '加载中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'getProduct',
        data: { productId }
      })
      
      if (result.result.success) {
        const product = result.result.data
        this.setData({
          form: {
            name: product.name || '',
            description: product.description || '',
            price: product.price ? product.price.toString() : '',
            originalPrice: product.originalPrice ? product.originalPrice.toString() : '',
            stock: product.stock ? product.stock.toString() : '',
            category: product.category || '',
            categoryName: product.categoryName || '',
            images: product.images || [],
            status: product.status || 'active'
          }
        })
      } else {
        wx.showToast({
          title: result.result.message || '加载失败',
          icon: 'none'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    } catch (error) {
      console.error('加载商品失败:', error)
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 加载分类列表
   */
  /**
   * 加载分类列表
   */
  async loadCategories() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'getCategories',
        data: {
          action: 'list'
        }
      })
      
      if (result.result.success) {
        this.setData({
          categories: result.result.data,
          filteredCategories: result.result.data
        })
      } else {
        console.error('加载分类失败:', result.result.message)
        // 如果云函数失败，使用默认分类
        this.setDefaultCategories()
      }
    } catch (error) {
      console.error('加载分类失败:', error)
      // 如果云函数调用失败，使用默认分类
      this.setDefaultCategories()
    }
  },

  setDefaultCategories() {
    const defaultCategories = [
      { _id: 'fruit', name: '水果', icon: '🍎' },
      { _id: 'vegetable', name: '蔬菜', icon: '🥬' },
      { _id: 'meat', name: '肉类', icon: '🥩' },
      { _id: 'seafood', name: '海鲜', icon: '🦐' },
      { _id: 'dairy', name: '乳制品', icon: '🥛' },
      { _id: 'grain', name: '粮油', icon: '🌾' }
    ]
    
    this.setData({
      categories: defaultCategories,
      filteredCategories: defaultCategories
    })
  },

  /**
   * 初始化默认分类数据
   */
  async initCategories() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'getCategories',
        data: {
          action: 'init'
        }
      })
      
      if (result.result.success) {
        console.log('默认分类初始化成功:', result.result.message)
        // 重新加载分类
        this.loadCategories()
      }
    } catch (error) {
      console.error('初始化分类失败:', error)
    }
  },

  /**
   * 表单输入处理
   * @param {Object} e - 事件对象
   */
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    const { value } = e.detail
    
    this.setData({
      [`form.${field}`]: value
    })
  },

  /**
   * 数字输入处理（价格、库存）
   * @param {Object} e - 事件对象
   */
  onNumberInput(e) {
    const { field } = e.currentTarget.dataset
    let { value } = e.detail
    
    // 只允许数字和小数点
    value = value.replace(/[^\d.]/g, '')
    
    // 确保只有一个小数点
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    
    // 限制小数位数
    if (parts[1] && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2)
    }
    
    this.setData({
      [`form.${field}`]: value
    })
  },

  /**
   * 打开分类选择器
   */
  openCategoryPicker() {
    this.setData({
      showCategoryPicker: true,
      categorySearchKeyword: '',
      filteredCategories: this.data.categories
    })
  },

  /**
   * 关闭分类选择器
   */
  closeCategoryPicker() {
    this.setData({
      showCategoryPicker: false
    })
  },

  /**
   * 分类搜索输入
   * @param {Object} e - 事件对象
   */
  onCategorySearchInput(e) {
    const keyword = e.detail.value
    const filtered = this.data.categories.filter(category => 
      category.name.toLowerCase().includes(keyword.toLowerCase())
    )
    
    this.setData({
      categorySearchKeyword: keyword,
      filteredCategories: filtered
    })
  },

  /**
   * 选择分类
   * @param {Object} e - 事件对象
   */
  onCategorySelect(e) {
    const { id, name } = e.currentTarget.dataset
    
    this.setData({
      'form.category': id,
      'form.categoryName': name,
      showCategoryPicker: false
    })
  },

  /**
   * 选择图片
   */
  onChooseImages() {
    const remainingCount = this.data.maxImages - this.data.form.images.length
    
    if (remainingCount <= 0) {
      wx.showToast({
        title: `最多只能上传${this.data.maxImages}张图片`,
        icon: 'none'
      })
      return
    }
    
    wx.chooseMedia({
      count: remainingCount,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.uploadImages(res.tempFiles)
      }
    })
  },

  /**
   * 上传图片
   * @param {Array} tempFiles - 临时文件列表
   */
  async uploadImages(tempFiles) {
    const uploadPromises = tempFiles.map(file => this.uploadSingleImage(file.tempFilePath))
    
    this.setData({
      uploadingCount: tempFiles.length
    })
    
    try {
      const results = await Promise.all(uploadPromises)
      const successUrls = results.filter(url => url)
      
      if (successUrls.length > 0) {
        this.setData({
          'form.images': [...this.data.form.images, ...successUrls]
        })
      }
    } catch (error) {
      console.error('上传图片失败:', error)
      wx.showToast({
        title: '图片上传失败',
        icon: 'none'
      })
    } finally {
      this.setData({
        uploadingCount: 0
      })
    }
  },

  /**
   * 上传单张图片
   * @param {string} filePath - 文件路径
   * @returns {Promise<string>} 上传后的URL
   */
  uploadSingleImage(filePath) {
    return new Promise((resolve) => {
      const cloudPath = `products/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
      
      wx.cloud.uploadFile({
        cloudPath,
        filePath,
        success: (res) => {
          resolve(res.fileID)
        },
        fail: (error) => {
          console.error('上传失败:', error)
          resolve(null)
        }
      })
    })
  },

  /**
   * 预览图片
   * @param {Object} e - 事件对象
   */
  onPreviewImage(e) {
    const { index } = e.currentTarget.dataset
    
    wx.previewImage({
      current: this.data.form.images[index],
      urls: this.data.form.images
    })
  },

  /**
   * 删除图片
   * @param {Object} e - 事件对象
   */
  onDeleteImage(e) {
    const { index } = e.currentTarget.dataset
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这张图片吗？',
      success: (res) => {
        if (res.confirm) {
          const images = [...this.data.form.images]
          images.splice(index, 1)
          this.setData({
            'form.images': images
          })
        }
      }
    })
  },

  /**
   * 设置封面图片
   * @param {Object} e - 事件对象
   */
  onSetCover(e) {
    const { index } = e.currentTarget.dataset
    const images = [...this.data.form.images]
    
    // 将选中的图片移到第一位
    const [coverImage] = images.splice(index, 1)
    images.unshift(coverImage)
    
    this.setData({
      'form.images': images
    })
    
    wx.showToast({
      title: '已设为封面',
      icon: 'success'
    })
  },

  /**
   * 表单验证
   * @returns {boolean} 验证结果
   */
  validate() {
    const { form } = this.data
    
    if (!form.name.trim()) {
      wx.showToast({
        title: '请输入商品名称',
        icon: 'none'
      })
      return false
    }
    
    if (!form.price || parseFloat(form.price) <= 0) {
      wx.showToast({
        title: '请输入正确的商品价格',
        icon: 'none'
      })
      return false
    }
    
    if (!form.stock || parseInt(form.stock) < 0) {
      wx.showToast({
        title: '请输入正确的库存数量',
        icon: 'none'
      })
      return false
    }
    
    if (!form.category) {
      wx.showToast({
        title: '请选择商品分类',
        icon: 'none'
      })
      return false
    }
    
    if (form.images.length === 0) {
      wx.showToast({
        title: '请至少上传一张商品图片',
        icon: 'none'
      })
      return false
    }
    
    return true
  },

  /**
   * 保存商品
   */
  async onSave() {
    if (!this.validate()) {
      return
    }
    
    if (this.data.loading) {
      return
    }
    
    this.setData({ loading: true })
    
    const { form, mode, productId } = this.data // 移除 merchantInfo
    
    // 准备数据
    const productData = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: parseFloat(form.price),
      originalPrice: form.originalPrice ? parseFloat(form.originalPrice) : null,
      stock: parseInt(form.stock),
      category: form.category,
      categoryName: form.categoryName,
      images: form.images,
      status: form.status
      // 移除 merchantId: merchantInfo._id
    }
    
    try {
      let result
      
      if (mode === 'add') {
        // 新增商品
        result = await wx.cloud.callFunction({
          name: 'addProduct',
          data: productData
        })
      } else {
        // 更新商品
        result = await wx.cloud.callFunction({
          name: 'updateProduct',
          data: {
            productId,
            ...productData
          }
        })
      }
      
      if (result.result.success) {
        wx.showToast({
          title: mode === 'add' ? '添加成功' : '更新成功',
          icon: 'success'
        })
        
        // 通知上级页面刷新
        const eventChannel = this.getOpenerEventChannel()
        if (eventChannel) {
          eventChannel.emit('productSaved')
        }
        
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({
          title: result.result.message || '保存失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('保存商品失败:', error)
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 取消编辑
   */
  onCancel() {
    wx.showModal({
      title: '确认退出',
      content: '退出后未保存的内容将丢失，确定要退出吗？',
      success: (res) => {
        if (res.confirm) {
          wx.navigateBack()
        }
      }
    })
  }
})