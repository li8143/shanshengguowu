const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 创建订单云函数（单商家版本）
 * 处理订单创建、库存扣减等逻辑
 */
exports.main = async (event, context) => {
  const { userOpenId, items, address, totalAmount, remark } = event
  
  try {
    // 数据验证
    if (!userOpenId || !items || !Array.isArray(items) || items.length === 0) {
      return {
        success: false,
        error: '订单数据不完整'
      }
    }
    
    if (!address || !address.name || !address.phone || !address.detail) {
      return {
        success: false,
        error: '收货地址信息不完整'
      }
    }
    
    // 生成订单号
    const orderNo = 'SSG' + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase()
    
    // 创建订单数据（无需商家ID）
    const orderData = {
      orderNo,
      userOpenId,
      items,
      address,
      totalAmount,
      remark: remark || '',
      status: 'pending', // pending, confirmed, shipped, delivered, cancelled
      createTime: new Date(),
      updateTime: new Date()
    }
    
    // 开启事务
    const transaction = await db.startTransaction()
    
    try {
      // 创建订单
      const orderResult = await transaction.collection('orders').add({
        data: orderData
      })
      
      // 扣减库存
      for (const item of items) {
        await transaction.collection('products')
          .doc(item.productId)
          .update({
            data: {
              stock: _.inc(-item.quantity),
              updateTime: new Date()
            }
          })
      }
      
      // 提交事务
      await transaction.commit()
      
      return {
        success: true,
        data: {
          orderId: orderResult._id,
          orderNo
        }
      }
    } catch (error) {
      // 回滚事务
      await transaction.rollback()
      throw error
    }
  } catch (error) {
    console.error('创建订单失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}