import { NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import { createClient } from "@/lib/supabase/server"

type IncomingItem = {
  id: string
  quantity: number
  size?: string | null
  color?: string | null
  age?: string | null
}

const PAYMENT_BUCKET = "shazz-payment-proofs"
const MAX_PROOF_SIZE = 5 * 1024 * 1024
const ALLOWED_PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"]

export async function POST(request: Request) {
  try {
    const formData = await request.formData()

    const customerName = String(formData.get("customer_name") ?? "").trim()
    const customerPhone = String(formData.get("customer_phone") ?? "").trim()
    const customerEmail = String(formData.get("customer_email") ?? "").trim()
    const customerAddress = String(formData.get("customer_address") ?? "").trim()
    const customerNote = String(formData.get("customer_note") ?? "").trim()
    const deliveryRegion = String(formData.get("delivery_region") ?? "").trim()
    const paymentType = String(formData.get("payment_method") ?? "").trim()
    const paymentMethodId = String(formData.get("payment_method_id") ?? "").trim()
    const paymentAmountText = String(formData.get("payment_amount") ?? "").trim()
    const transactionId = String(formData.get("payment_transaction_id") ?? "").trim()

    let incomingItems: IncomingItem[]

    try {
      incomingItems = JSON.parse(String(formData.get("items") ?? "[]"))
    } catch {
      return NextResponse.json({ error: "Invalid cart data." }, { status: 400 })
    }

    if (!customerName || !customerPhone || !customerAddress) {
      return NextResponse.json(
        { error: "Name, phone and address are required." },
        { status: 400 }
      )
    }

    if (!["inside_dhaka", "outside_dhaka"].includes(deliveryRegion)) {
      return NextResponse.json(
        { error: "Please select a valid delivery region." },
        { status: 400 }
      )
    }

    if (!Array.isArray(incomingItems) || incomingItems.length === 0) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 })
    }

    if (!["cod", "mobile_banking", "bank"].includes(paymentType)) {
      return NextResponse.json({ error: "Please select a valid payment method." }, { status: 400 })
    }

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

    for (const item of incomingItems) {
      if (
        !item ||
        typeof item.id !== "string" ||
        !uuidPattern.test(item.id) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      ) {
        return NextResponse.json(
          { error: "Invalid product or quantity in your cart." },
          { status: 400 }
        )
      }

      if (typeof item.age !== "string" || !item.age.trim()) {
        return NextResponse.json(
          { error: "Please select an age group for every product." },
          { status: 400 }
        )
      }
    }

    const supabase = await createClient()
    const productIds = [...new Set(incomingItems.map((item) => item.id))]

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id,name,slug,price,image_url,sizes,colors,age_groups,is_active")
      .in("id", productIds)
      .eq("is_active", true)

    if (productsError) {
      return NextResponse.json(
        { error: "Unable to verify products. Please try again." },
        { status: 500 }
      )
    }

    if (!products || products.length !== productIds.length) {
      return NextResponse.json(
        { error: "One or more products are unavailable." },
        { status: 400 }
      )
    }

    const productMap = new Map(products.map((product) => [product.id, product]))

    const orderItems = incomingItems.map((item) => {
      const product = productMap.get(item.id)

      if (!product) {
        throw new Error("A selected product is unavailable.")
      }

      const sizes = product.sizes ?? []
      const colors = product.colors ?? []

      if (sizes.length > 0 && !sizes.includes(item.size ?? "")) {
        throw new Error(`Please select a valid size for ${product.name}.`)
      }

      if (colors.length > 0 && !colors.includes(item.color ?? "")) {
        throw new Error(`Please select a valid color for ${product.name}.`)
      }

      const ageGroups = product.age_groups ?? []

      if (!ageGroups.includes(item.age ?? "")) {
        throw new Error(
          `Selected age group is not available for ${product.name}. Please choose an available age group.`
        )
      }

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: Number(product.price),
        quantity: item.quantity,
        image_url: product.image_url,
        size: item.size || null,
        color: item.color || null,
        age: item.age,
      }
    })

    const subtotal = orderItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    )

    const { data: deliverySetting, error: deliveryError } = await supabase
      .from("delivery_settings")
      .select("charge")
      .eq("region", deliveryRegion)
      .single()

    if (deliveryError || !deliverySetting) {
      console.error("Delivery charge lookup failed:", deliveryError)
      return NextResponse.json(
        { error: "Delivery charge could not be verified. Please try again." },
        { status: 500 }
      )
    }

    const deliveryCharge = Number(deliverySetting.charge)

    if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) {
      return NextResponse.json(
        { error: "Invalid delivery charge configuration." },
        { status: 500 }
      )
    }

    const orderTotal = subtotal + deliveryCharge
    const receiptToken = randomUUID()

    let paymentProvider: string | null = null
    let paymentAmount: number | null = null
    let paymentTransactionId: string | null = null
    let paymentScreenshotPath: string | null = null

    if (paymentType !== "cod") {
      if (!uuidPattern.test(paymentMethodId)) {
        return NextResponse.json(
          { error: "Please select a valid payment account." },
          { status: 400 }
        )
      }

      const { data: paymentMethod, error: methodError } = await supabase
        .from("payment_methods")
        .select("id,method_type,provider,account_number,is_active")
        .eq("id", paymentMethodId)
        .eq("is_active", true)
        .maybeSingle()

      if (
        methodError ||
        !paymentMethod ||
        paymentMethod.method_type !== paymentType
      ) {
        return NextResponse.json(
          { error: "The selected payment account is unavailable." },
          { status: 400 }
        )
      }

      paymentAmount = Number(paymentAmountText)

      if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        return NextResponse.json(
          { error: "Please enter a valid payment amount." },
          { status: 400 }
        )
      }

      const proof = formData.get("payment_screenshot")
      const hasScreenshot = proof instanceof File && proof.size > 0

      if (transactionId.length > 150) {
        return NextResponse.json(
          { error: "Transaction ID must not exceed 150 characters." },
          { status: 400 }
        )
      }

      if (!transactionId && !hasScreenshot) {
        return NextResponse.json(
          { error: "Enter a Transaction ID or upload a payment screenshot." },
          { status: 400 }
        )
      }

      if (hasScreenshot && !transactionId) {
        if (
          proof.size > MAX_PROOF_SIZE ||
          !ALLOWED_PROOF_TYPES.includes(proof.type)
        ) {
          return NextResponse.json(
            { error: "Screenshot must be JPG, PNG or WebP and no larger than 5 MB." },
            { status: 400 }
          )
        }

        const extension =
          proof.type === "image/jpeg" ? "jpg" :
          proof.type === "image/png" ? "png" : "webp"

        const proofPath = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`

        const { error: uploadError } = await supabase.storage
          .from(PAYMENT_BUCKET)
          .upload(proofPath, proof, {
            contentType: proof.type,
            cacheControl: "3600",
            upsert: false,
          })

        if (uploadError) {
          console.error("Payment proof upload failed:", uploadError)
          return NextResponse.json(
            { error: "Payment screenshot could not be uploaded. Please try again." },
            { status: 500 }
          )
        }

        paymentScreenshotPath = proofPath
      }

      paymentProvider = paymentMethod.provider
      paymentTransactionId = transactionId || null
    }

    const orderId = randomUUID()

    const { error: insertError } = await supabase
      .from("orders")
      .insert({
        id: orderId,
        order_number: orderId,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail || null,
        customer_address: customerAddress,
        customer_note: customerNote || null,
        items: orderItems,
        subtotal,
        delivery_region: deliveryRegion,
        delivery_charge: deliveryCharge,
        total: orderTotal,
        receipt_token: receiptToken,
        delivery_charge_note: `Delivery charge: ${deliveryCharge}`,
        payment_method: paymentType,
        payment_provider: paymentProvider,
        payment_amount: paymentAmount,
        payment_transaction_id: paymentTransactionId,
        payment_screenshot_path: paymentScreenshotPath,
        payment_status: "pending",
        order_status: "pending",
      })

    if (insertError) {
      console.error("Order insert failed:", insertError)
      return NextResponse.json(
        {
          success: false,
          error: insertError.message || "Order could not be saved. Please try again.",
        },
        { status: 500 }
      )
    }

    // Do not request a SELECT representation after INSERT: public checkout may
    // have INSERT permission without SELECT permission under Supabase RLS.
    // The UUID and receipt token were generated above and are sufficient here.
    return NextResponse.json(
      {
        success: true,
        order_id: orderId,
        receipt_token: receiptToken,
        receipt: {
          subtotal,
          delivery_region: deliveryRegion,
          delivery_charge: deliveryCharge,
          total: orderTotal,
          order_status: "pending",
          payment_status: "pending",
        },
      },
      { status: 201 }
    )
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected order error."

    return NextResponse.json({ error: message }, { status: 400 })
  }
}
