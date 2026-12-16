import "leaflet"

declare module "leaflet" {
  export interface HeatMapOptions {
    minOpacity?: number
    maxZoom?: number
    max?: number
    radius?: number
    blur?: number
    gradient?: Record<number, string>
  }

  export type HeatLatLngTuple = [number, number, number]

  export interface HeatLayer extends Layer {
    setOptions(options: HeatMapOptions): this
    addLatLng(latlng: LatLngExpression | HeatLatLngTuple): this
    setLatLngs(latlngs: Array<LatLngExpression | HeatLatLngTuple>): this
    redraw(): this
  }

  export function heatLayer(
    latlngs: Array<LatLngExpression | HeatLatLngTuple>,
    options?: HeatMapOptions
  ): HeatLayer
}
