// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const productsCollection = db.collection('products')

/**
 * 删除商品云函数
 */
exports.main = async (event, context) => {
  const { productId } = event
  
  if (!productId) {
    return {
      success: false,
      message: '商品ID不能为空'
    }
  }
  
  try {
    // 检查商品是否存在
    const productResult = await productsCollection.doc(productId).get()
    
    if (!productResult.data) {
      return {
        success: false,
        message: '商品不存在'
      }
    }
    
    // 检查是否有未完成的订单包含此商品
    const ordersCollection = db.collection('orders')
    const orderResult = await ordersCollection
      .where({
        'items.productId': productId,
        status: db.command.in(['pending', 'paid', 'shipped'])
      })
      .count()
    
    if (orderResult.total > 0) {
      return {
        success: false,
        message: `该商品有 ${orderResult.total} 个未完成的订单，无法删除`
      }
    }
    
    // 删除商品
    const result = await productsCollection.doc(productId).remove()
    
    return {
      success: true,
      data: result,
      message: '商品删除成功'
    }
  } catch (error) {
    console.error('删除商品失败:', error)
    return {
      success: false,
      message: '删除商品失败',
      error: error.message
    }
  }
}