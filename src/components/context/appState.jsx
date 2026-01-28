import React from 'react'
import AppContext from './appContext'
import { useState, useCallback } from 'react'

const AppState = (props) => {
    const [helloworld, setHelloworld] = useState("Helloworld")
    const [stockImages, setStockImages] = useState([])
    const [stockLoading, setStockLoading] = useState(false)
    const [stickers, setStickers] = useState([])
    const [stickersLoading, setStickersLoading] = useState(false)
    const [shapes, setShapes] = useState([])
    const [shapesLoading, setShapesLoading] = useState(false)

    const fetchUnsplashPhotos = useCallback(async () => {
        try {
            if (stockImages.length) return
            setStockLoading(true)
            const res = await fetch('https://api.unsplash.com/photos/?client_id=6oCPvvUOTULz5yQV7S2kdfppuRALMVYVUPzQJmSpxCg&per_page=20')
            if (!res.ok) throw new Error('Unsplash request failed')
            const data = await res.json()
            setStockImages(Array.isArray(data) ? data : [])
        } catch (e) {
            setStockImages([])
        } finally {
            setStockLoading(false)
        }
    }, [stockImages.length])

    const fetchKlipyStickers = useCallback(async () => {
        try {
            if (stickers.length) return
            setStickersLoading(true)
            const res = await fetch('https://api.klipy.com/api/v1/3PDohukwkwKJUqLaPPgFuk9Lr75pavtYdlIDCS9caxeWoLTrPynID64XtVQ3R2G0/stickers/trending')
            if (!res.ok) throw new Error('Klipy request failed')
            const json = await res.json()
            const items = Array.isArray(json?.data?.data) ? json.data.data : []
            setStickers(items)
        } catch (e) {
            setStickers([])
        } finally {
            setStickersLoading(false)
        }
    }, [stickers.length])

    // Iconify: fetch a collection and build SVG URLs e.g. https://api.iconify.design/mdi:home.svg
    const fetchIconifyShapes = useCallback(async () => {
        try {
            if (shapes.length) return
            setShapesLoading(true)
            // Use Material Design Icons collection (mdi)
            const res = await fetch('https://api.iconify.design/collection?prefix=mdi')
            if (!res.ok) throw new Error('Iconify request failed')
            const json = await res.json()
            // Per Iconify docs, collection payload contains:
            // - categories: { [categoryName]: string[] }
            // - uncategorized: string[]
            // Build a flat list of icon names from both sources.
            const categoryIcons = json && json.categories && typeof json.categories === 'object'
                ? Object.values(json.categories).flat()
                : []
            const uncategorized = Array.isArray(json?.uncategorized) ? json.uncategorized : []
            const allNames = Array.from(new Set([...(categoryIcons || []), ...(uncategorized || [])]))
            // Pick common geometric shapes
            const wanted = allNames.filter(n =>
                /(circle|square|triangle|hexagon|octagon|pentagon|star|heart|diamond|rhombus|ellipse|rectangle|polygon|shape)/i.test(n)
            ).slice(0, 60)
            const items = wanted.map(n => ({
                id: `mdi:${n}`,
                name: n,
                svg: `https://api.iconify.design/mdi:${n}.svg`
            }))
            setShapes(items)
        } catch (e) {
            setShapes([])
        } finally {
            setShapesLoading(false)
        }
    }, [shapes.length])
    
    return (
        <AppContext.Provider value={{helloworld, stockImages, stockLoading, fetchUnsplashPhotos, stickers, stickersLoading, fetchKlipyStickers, shapes, shapesLoading, fetchIconifyShapes}}>
            {props.children}
        </AppContext.Provider>
    )
}


export default AppState
