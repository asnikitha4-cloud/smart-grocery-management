import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(null)
const CART_STORAGE_KEY = 'smart-grocery-cart'
const WISHLIST_STORAGE_KEY = 'smart-grocery-wishlist'

function readSavedCart() {
	try {
		const savedCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]')
		if (!Array.isArray(savedCart)) return []

		return savedCart
			.filter((item) => item && typeof item.name === 'string' && Number.isFinite(Number(item.price)))
			.map((item) => ({
				...item,
				price: Number(item.price),
				quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
			}))
	} catch {
		return []
	}
}

function readSavedWishlist() {
	try {
		const savedWishlist = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || '[]')
		if (!Array.isArray(savedWishlist)) return []

		return savedWishlist.filter((item) => item && typeof item.name === 'string' && Number.isFinite(Number(item.price)))
	} catch {
		return []
	}
}

export function CartProvider({ children }) {
	const [items, setItems] = useState(readSavedCart)
	const [wishlistItems, setWishlistItems] = useState(readSavedWishlist)
	const itemCount = items.reduce((count, item) => count + item.quantity, 0)
	const subtotal = items.reduce((amount, item) => amount + item.price * item.quantity, 0)
	const wishlistCount = wishlistItems.length

	useEffect(() => {
		localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
	}, [items])

	useEffect(() => {
		localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistItems))
	}, [wishlistItems])

	function addToCart(product) {
		setItems((currentItems) => {
			const existingItem = currentItems.find((item) => item.name === product.name)
			if (existingItem) {
				return currentItems.map((item) => item.name === product.name
					? { ...item, quantity: item.quantity + 1 }
					: item)
			}
			return [...currentItems, { ...product, quantity: 1 }]
		})
	}

	function increaseQuantity(productName) {
		setItems((currentItems) => currentItems.map((item) => item.name === productName
			? { ...item, quantity: item.quantity + 1 }
			: item))
	}

	function decreaseQuantity(productName) {
		setItems((currentItems) => currentItems.map((item) => item.name === productName && item.quantity > 1
			? { ...item, quantity: item.quantity - 1 }
			: item))
	}

	function removeFromCart(productName) {
		setItems((currentItems) => currentItems.filter((item) => item.name !== productName))
	}

	function clearCart() {
		setItems([])
	}

	function toggleWishlist(product) {
		setWishlistItems((currentItems) => currentItems.some((item) => item.name === product.name)
			? currentItems.filter((item) => item.name !== product.name)
			: [...currentItems, { ...product }])
	}

	function removeFromWishlist(productName) {
		setWishlistItems((currentItems) => currentItems.filter((item) => item.name !== productName))
	}

	function moveToCart(product) {
		addToCart(product)
		removeFromWishlist(product.name)
	}

	return (
		<CartContext.Provider value={{
			items,
			itemCount,
			subtotal,
			addToCart,
			increaseQuantity,
			decreaseQuantity,
			removeFromCart,
			clearCart,
			wishlistItems,
			wishlistCount,
			toggleWishlist,
			removeFromWishlist,
			moveToCart,
		}}>
			{children}
		</CartContext.Provider>
	)
}

export function useCart() {
	const context = useContext(CartContext)
	if (!context) throw new Error('useCart must be used within a CartProvider')
	return context
}
