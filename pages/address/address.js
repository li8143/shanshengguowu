// pages/address/address.js
const app = getApp()

Page({
  data: {
    addressList: [],
    loading: false,
    selectMode: false, // 选择模式
    selectedId: '', // 选中的地址ID
    showModal: false,
    editMode: false,
    currentAddressId: '',
    formData: {
      name: '',
      phone: '',
      province: '',
      city: '',
      district: '',
      detail: '',
      tag: '',
      isDefault: false,
      longitude: 0,
      latitude: 0
    },
    markers: [],
    showTagModal: false,
    customTag: '',
    customTagInput: ''
  },

  onLoad(options) {
    // 检查是否为选择模式
    if (options.select === 'true') {
      this.setData({ selectMode: true })
      wx.setNavigationBarTitle({
        title: '选择收货地址'
      })
    }
    
    this.checkLogin()
    this.loadAddressList()
  },

  onShow() {
    // 刷新地址列表
    this.loadAddressList()
  },

  // 检查登录状态
  checkLogin() {
    if (!app.globalData.isLogin) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            })
          }
        }
      })
    }
  },

  // 加载地址列表
  loadAddressList() {
    if (!app.globalData.userInfo) {
      return
    }

    this.setData({ loading: true })
    
    const db = wx.cloud.database()
    db.collection('addresses')
      .where({
        userId: app.globalData.userInfo.openid
      })
      .orderBy('isDefault', 'desc')
      .orderBy('updateTime', 'desc')
      .get()
      .then(res => {
        this.setData({
          addressList: res.data,
          loading: false
        })
      })
      .catch(err => {
        console.error('加载地址列表失败:', err)
        this.setData({ loading: false })
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      })
  },

  // 选择地址（选择模式下）
  onSelectAddress(e) {
    const address = e.currentTarget.dataset.address
    
    // 返回选中的地址
    const pages = getCurrentPages()
    const prevPage = pages[pages.length - 2]
    
    if (prevPage) {
      prevPage.setData({
        selectedAddress: address
      })
      
      // 如果有回调函数，执行回调
      if (prevPage.onAddressSelected) {
        prevPage.onAddressSelected(address)
      }
    }
    
    wx.navigateBack()
  },

  // 新增地址
  onAddAddress() {
    this.setData({
      showModal: true,
      editMode: false,
      currentAddressId: '',
      formData: {
        name: '',
        phone: '',
        province: '',
        city: '',
        district: '',
        detail: '',
        tag: '',
        isDefault: this.data.addressList.length === 0, // 第一个地址默认为默认地址
        longitude: 0,
        latitude: 0
      },
      markers: []
    })
    
    // 获取当前位置
    this.getCurrentLocation()
  },

  // 编辑地址
  onEditAddress(e) {
    const addressId = e.currentTarget.dataset.id
    const address = this.data.addressList.find(item => item._id === addressId)
    
    if (!address) return
    
    this.setData({
      showModal: true,
      editMode: true,
      currentAddressId: addressId,
      formData: {
        name: address.name,
        phone: address.phone,
        province: address.province,
        city: address.city,
        district: address.district,
        detail: address.detail,
        tag: address.tag || '',
        isDefault: address.isDefault,
        longitude: address.longitude || 0,
        latitude: address.latitude || 0
      },
      markers: address.longitude && address.latitude ? [{
        id: 1,
        longitude: address.longitude,
        latitude: address.latitude,
        iconPath: '/images/marker.png',
        width: 30,
        height: 30
      }] : []
    })
  },

  // 删除地址
  onDeleteAddress(e) {
    const addressId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个地址吗？',
      success: (res) => {
        if (res.confirm) {
          this.deleteAddress(addressId)
        }
      }
    })
  },

  // 执行删除地址
  deleteAddress(addressId) {
    wx.showLoading({ title: '删除中...' })
    
    const db = wx.cloud.database()
    db.collection('addresses')
      .doc(addressId)
      .remove()
      .then(() => {
        wx.hideLoading()
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })
        
        this.loadAddressList()
      })
      .catch(err => {
        wx.hideLoading()
        console.error('删除地址失败:', err)
        wx.showToast({
          title: '删除失败',
          icon: 'none'
        })
      })
  },

  // 关闭弹窗
  onCloseModal() {
    this.setData({ showModal: false })
  },

  // 输入框变化
  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    this.setData({
      [`formData.${field}`]: value
    })
  },

  // 地区选择
  onRegionPick(e) {
    const [province, city, district] = e.detail.value
    
    this.setData({
      'formData.province': province,
      'formData.city': city,
      'formData.district': district
    })
  },

  // 标签选择
  onTagSelect(e) {
    const tag = e.currentTarget.dataset.tag
    this.setData({
      'formData.tag': tag
    })
  },

  // 自定义标签
  onCustomTag() {
    this.setData({
      showTagModal: true,
      customTagInput: this.data.customTag
    })
  },

  // 关闭标签弹窗
  onCloseTagModal() {
    this.setData({ showTagModal: false })
  },

  // 自定义标签输入
  onCustomTagInput(e) {
    this.setData({
      customTagInput: e.detail.value
    })
  },

  // 确认自定义标签
  onConfirmCustomTag() {
    const tag = this.data.customTagInput.trim()
    
    if (!tag) {
      wx.showToast({
        title: '请输入标签名称',
        icon: 'none'
      })
      return
    }
    
    this.setData({
      customTag: tag,
      'formData.tag': tag,
      showTagModal: false
    })
  },

  // 默认地址开关
  onDefaultChange(e) {
    this.setData({
      'formData.isDefault': e.detail.value
    })
  },

  // 获取当前位置
  getCurrentLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          'formData.longitude': res.longitude,
          'formData.latitude': res.latitude,
          markers: [{
            id: 1,
            longitude: res.longitude,
            latitude: res.latitude,
            iconPath: '/images/marker.png',
            width: 30,
            height: 30
          }]
        })
      },
      fail: (err) => {
        console.error('获取位置失败:', err)
        wx.showToast({
          title: '获取位置失败',
          icon: 'none'
        })
      }
    })
  },

  // 定位按钮
  onGetLocation() {
    this.getCurrentLocation()
  },

  // 选择位置
  onChooseLocation() {
    wx.chooseLocation({
      latitude: this.data.formData.latitude || 39.908823,
      longitude: this.data.formData.longitude || 116.397470,
      success: (res) => {
        this.setData({
          'formData.longitude': res.longitude,
          'formData.latitude': res.latitude,
          markers: [{
            id: 1,
            longitude: res.longitude,
            latitude: res.latitude,
            iconPath: '/images/marker.png',
            width: 30,
            height: 30
          }]
        })
        
        // 解析地址信息
        if (res.address) {
          this.parseAddress(res.address)
        }
      },
      fail: (err) => {
        console.error('选择位置失败:', err)
      }
    })
  },

  // 地图点击
  onMapTap(e) {
    const { longitude, latitude } = e.detail
    
    this.setData({
      'formData.longitude': longitude,
      'formData.latitude': latitude,
      markers: [{
        id: 1,
        longitude,
        latitude,
        iconPath: '/images/marker.png',
        width: 30,
        height: 30
      }]
    })
  },

  // 解析地址信息
  parseAddress(address) {
    // 这里可以调用地图API解析地址
    // 简单的地址解析逻辑
    const provinces = ['北京', '上海', '天津', '重庆', '河北', '山西', '辽宁', '吉林', '黑龙江', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '海南', '四川', '贵州', '云南', '陕西', '甘肃', '青海', '台湾', '内蒙古', '广西', '西藏', '宁夏', '新疆', '香港', '澳门']
    
    for (let province of provinces) {
      if (address.includes(province)) {
        this.setData({
          'formData.province': province
        })
        break
      }
    }
  },

  // 保存地址
  onSaveAddress() {
    const { formData } = this.data
    
    // 表单验证
    if (!formData.name.trim()) {
      wx.showToast({
        title: '请输入收货人姓名',
        icon: 'none'
      })
      return
    }
    
    if (!formData.phone.trim()) {
      wx.showToast({
        title: '请输入手机号',
        icon: 'none'
      })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      wx.showToast({
        title: '手机号格式不正确',
        icon: 'none'
      })
      return
    }
    
    if (!formData.province || !formData.city || !formData.district) {
      wx.showToast({
        title: '请选择所在地区',
        icon: 'none'
      })
      return
    }
    
    if (!formData.detail.trim()) {
      wx.showToast({
        title: '请输入详细地址',
        icon: 'none'
      })
      return
    }
    
    wx.showLoading({ title: '保存中...' })
    
    const db = wx.cloud.database()
    const addressData = {
      ...formData,
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      detail: formData.detail.trim(),
      userId: app.globalData.userInfo.openid,
      updateTime: Date.now()
    }
    
    // 如果设置为默认地址，先取消其他默认地址
    const savePromise = formData.isDefault ? 
      this.clearOtherDefault().then(() => this.saveAddressData(addressData)) :
      this.saveAddressData(addressData)
    
    savePromise
      .then(() => {
        wx.hideLoading()
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        })
        
        this.setData({ showModal: false })
        this.loadAddressList()
      })
      .catch(err => {
        wx.hideLoading()
        console.error('保存地址失败:', err)
        wx.showToast({
          title: '保存失败',
          icon: 'none'
        })
      })
  },

  // 清除其他默认地址
  clearOtherDefault() {
    const db = wx.cloud.database()
    return db.collection('addresses')
      .where({
        userId: app.globalData.userInfo.openid,
        isDefault: true
      })
      .update({
        data: {
          isDefault: false
        }
      })
  },

  // 保存地址数据
  saveAddressData(addressData) {
    const db = wx.cloud.database()
    
    if (this.data.editMode) {
      // 更新地址
      return db.collection('addresses')
        .doc(this.data.currentAddressId)
        .update({
          data: addressData
        })
    } else {
      // 新增地址
      addressData.createTime = Date.now()
      return db.collection('addresses').add({
        data: addressData
      })
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadAddressList()
    wx.stopPullDownRefresh()
  }
})