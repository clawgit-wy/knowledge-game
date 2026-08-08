// GeoGebra API 最小类型声明
declare global {
  interface Window {
    GGBApplet: new (params: Record<string, unknown>, html5?: boolean) => {
      inject: (containerId: string) => void
    }
  }
}

export interface GgbAppletAPI {
  evalCommand: (cmd: string) => string
  getValue: (name: string) => number
  getXcoord: (name: string) => number
  getYcoord: (name: string) => number
  existsObject: (name: string) => boolean
  evalCommandGetLabels: (cmd: string) => string
  renameObject: (oldName: string, newName: string) => boolean
  deleteObject: (name: string) => void
  setLabelVisible: (name: string, visible: boolean) => void
  setColor: (name: string, r: number, g: number, b: number) => void
  setLineStyle: (name: string, style: number) => void
  registerObjectUpdateListener: (name: string, callback: string) => void
  registerAddListener: (callback: string) => void
}

export {}
