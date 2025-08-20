const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 添加商品云函数（单商家版本）
 * 创建新商品记录
 */
exports.main = async (event, context) => {
  const { name, description, price, originalPrice, stock, category, images, unit } = event
  
  try {
    // 数据验证（移除merchantId校验）
    if (!name || !price || stock === undefined) {
      return {
        success: false,
        error: '商品名称、价格和库存不能为空'
      }
    }
    
    if (price <= 0 || stock < 0) {
      return {
        success: false,
        error: '价格必须大于0，库存不能小于0'
      }
    }
    
    // 创建商品数据（无需商家ID）
    const productData = {
      name,
      description: description || '',
      price: parseFloat(price),
      originalPrice: originalPrice ? parseFloat(originalPrice) : parseFloat(price),
      stock: parseInt(stock),
      category: category || '其他',
      images: images || [],
      unit: unit || '件',
      status: 'active', // active, inactive
      createTime: new Date(),
      updateTime: new Date()
    }
    
    const result = await db.collection('products').add({
      data: productData
    })
    
    return {
      success: true,
      data: {
        productId: result._id
      }
    }
  } catch (error) {
    console.error('添加商品失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}