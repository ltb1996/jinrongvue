import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core'
import variant from '@jitl/quickjs-singlefile-browser-release-sync'

// A fresh runtime per job. No host objects, DOM, modules or network exposed to the guest.
self.onmessage = async ({ data }: MessageEvent<string>) => {
  try {
    if (typeof data !== 'string' || data.length > 32000) throw Error('代码最多 32000 个字符。')
    const module = await newQuickJSWASMModuleFromVariant(variant)
    const vm = module.newContext()
    try {
      vm.runtime.setMemoryLimit(16 * 1024 * 1024)
      vm.runtime.setMaxStackSize(320 * 1024)
      const end = Date.now() + 900
      vm.runtime.setInterruptHandler(() => Date.now() > end)
      const program = `(function(){
    const lines=[]
    let length=0
    const write=(...values)=>{
     const line=values.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(' ')
     length+=line.length
     if(length>32000||lines.length>=300)throw Error('输出超过上限')
     lines.push(line)
    }
    const console=Object.freeze({log:write,warn:write,error:write})
    ;(function(){
    ${data}
    }).call(undefined)
    return lines.join('\\n')
   })()`
      const result = vm.evalCode(program)
      if (result.error) {
        const error = vm.dump(result.error)
        result.error.dispose()
        throw Error(
          String(error?.message ?? error)
            .slice(0, 800)
            .replace('interrupted', '执行超时，请检查循环。'),
        )
      }
      const output = vm.getString(result.value).slice(0, 32000)
      result.value.dispose()
      self.postMessage({ output: output || '运行结束，没有控制台输出。' })
    } finally {
      vm.dispose()
    }
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : '运行失败' })
  }
}
