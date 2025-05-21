<script setup lang="ts">
import { ref, onMounted, inject, watch, type Ref, onBeforeUnmount } from "vue";
import { alarmNum } from "@/api";
import { graphic } from "echarts/core";
import { ElMessage } from "element-plus";
import BorderBox13 from "@/components/datav/border-box-13";

const option = ref({});
const chartInstance = ref(null);
const uploadedData = inject<Ref<any[]>>('uploadedData');
// 使用更适合requestAnimationFrame的变量
const animationTimer = ref<number | null>(null);
const originalData = ref<{xData: any[], yData: any[], yData2: any[]}>({
  xData: [],
  yData: [],
  yData2: []
});
// 标记是否初始化完成，控制动画速度
const isInitialized = ref(false);

// 加速数据获取过程
const getData = () => {
  // 立即设置初始默认数据，不等待API响应
  const initData = {
    xData: ['2021-11-01', '2021-12-01', '2022-01-01', '2022-02-01', '2022-03-01', '2022-04-01'],
    yData: [300, 600, 500, 400, 600, 700],
    yData2: [200, 400, 300, 600, 200, 400]
  };
  
  // 先显示占位数据
  setOption(initData.xData, initData.yData, initData.yData2);
  
  // 然后加载实际数据
  if (uploadedData?.value) {
    // 只取前6个数据点
    const limitedData = uploadedData.value.slice(0, 6);
    const dates = limitedData.map((item: any) => item.createtime);
    const numOneValues = limitedData.map((item: any) => Number(item.numone) || 0);
    const numTwoValues = limitedData.map((item: any) => Number(item.numtwo) || 0);
    setOption(dates, numOneValues, numTwoValues);
    // 已初始化标记
    isInitialized.value = true;
  } else {
    // 否则使用原有的 API 数据
    alarmNum()
      .then((res) => {
        if (res.success) {
          // 同样只取前6个数据点
          const dates = res.data.dateList.slice(0, 6);
          const numList = res.data.numList.slice(0, 6);
          const numList2 = res.data.numList2.slice(0, 6);
          setOption(dates, numList, numList2);
        } else {
          ElMessage({
            message: res.msg,
            type: "warning",
          });
        }
        // 已初始化标记
        isInitialized.value = true;
      })
      .catch((err) => {
        ElMessage.error(err);
        // 即使出错也标记为已初始化
        isInitialized.value = true;
      });
  }
  
  // 立即启动波浪动画，不等待API响应
  startWaveAnimation();
};

// 监听上传数据的变化
watch(() => uploadedData?.value, (newVal) => {
  if (newVal) {
    getData();
  }
}, { deep: true });

const setOption = async (xData: any[], yData: any[], yData2: any[]) => {
  // 保存原始数据，用于动画
  originalData.value = {
    xData: [...xData],
    yData: [...yData],
    yData2: [...yData2]
  };
  
  option.value = {
    xAxis: {
      type: "category",
      data: xData,
      boundaryGap: false,
      splitLine: {
        show: true,
        lineStyle: {
          color: "rgba(31,99,163,.2)",
        },
      },
      axisLine: {
        lineStyle: {
          color: "rgba(31,99,163,.1)",
        },
      },
      axisLabel: {
        color: "#7EB7FD",
        fontWeight: "500",
        fontSize: 12,
        margin: 8,
        interval: 0
      },
      axisTick: {
        alignWithLabel: true
      },
      splitNumber: 5
    },
    yAxis: {
      type: "value",
      splitLine: {
        show: true,
        lineStyle: {
          color: "rgba(31,99,163,.2)",
        },
      },
      axisLine: {
        lineStyle: {
          color: "rgba(31,99,163,.1)",
          fontSize: 16
        },
      },
      axisLabel: {
        color: "#7EB7FD",
        fontWeight: "500",
      },
      // 设置最小值为0，防止出现负值
      min: 0
    },
    tooltip: {
      trigger: "axis",
      backgroundColor: "rgba(0,0,0,.6)",
      borderColor: "rgba(147, 235, 248, .8)",
      textStyle: {
        color: "#FFF",
      },
      formatter: function(params: any) {
        // 自定义tooltip内容，只显示整数
        let result = params[0].name + '<br/>';
        
        // 遍历所有数据系列
        params.forEach((item: any) => {
          // 使用Math.round取整
          const roundedValue = Math.round(item.value);
          // 构建只有整数的提示内容
          const marker = `<span style="display:inline-block;margin-right:5px;border-radius:50%;width:10px;height:10px;background-color:${item.color};"></span>`;
          result += marker + item.seriesName + '：' + roundedValue + '<br/>';
        });
        
        return result;
      }
    },
    grid: {
      //布局
      show: true,
      left: "10px",
      right: "39px",
      bottom: "10px",
      top: "32px",
      containLabel: true,
      borderColor: "#1F63A3",
    },
    // 加速初始化动画，使图表快速呈现
    animation: true,
    animationDuration: 0, // 初始化时几乎无动画
    animationDurationUpdate: 300, // 后续更新保持适当动画
    animationEasing: 'linear', // 简单线性初始化
    animationEasingUpdate: 'sinusoidalInOut', // 更新时保持丝滑效果
    series: [
      {
        data: yData,
        type: "line",
        smooth: true, // 保持平滑
        smoothMonotone: null, // 允许曲线更自由
        symbol: "none", // 去除点
        name: "1",
        color: "rgba(252,144,16,.7)",
        // 增强线条效果
        lineStyle: {
          width: 3.5, // 增加线宽
          shadowColor: 'rgba(252,144,16,.5)',
          shadowBlur: 8 // 增加模糊度
        },
        areaStyle: {
          //右，下，左，上
          color: new graphic.LinearGradient(
            0,
            0,
            0,
            1,
            [
              {
                offset: 0,
                color: "rgba(252,144,16,.7)",
              },
              {
                offset: 0.5, // 添加中间过渡色
                color: "rgba(252,144,16,.3)",
              },
              {
                offset: 1,
                color: "rgba(252,144,16,.0)",
              },
            ],
            false
          ),
        },
      },
      {
        data: yData2,
        type: "line",
        smooth: true, // 保持平滑
        smoothMonotone: null, // 允许曲线更自由
        symbol: "none", // 去除点
        name: "2",
        color: "rgba(9,202,243,.7)",
        // 增强线条效果
        lineStyle: {
          width: 3.5, // 增加线宽
          shadowColor: 'rgba(9,202,243,.5)',
          shadowBlur: 8 // 增加模糊度
        },
        areaStyle: {
          //右，下，左，上
          color: new graphic.LinearGradient(
            0,
            0,
            0,
            1,
            [
              {
                offset: 0,
                color: "rgba(9,202,243,.7)",
              },
              {
                offset: 0.5, // 添加中间过渡色
                color: "rgba(9,202,243,.3)",
              },
              {
                offset: 1,
                color: "rgba(9,202,243,.0)",
              },
            ],
            false
          ),
        },
      },
    ],
  };
};

// 创建波浪动画效果 - 使用requestAnimationFrame代替setInterval获得更丝滑的效果
const startWaveAnimation = () => {
  // 清除可能存在的之前的动画帧
  if (animationTimer.value) {
    cancelAnimationFrame(animationTimer.value);
    animationTimer.value = null;
  }
  
  let phase = 0;
  let lastTime = 0; // 上一帧时间
  const minSpeed = 0.05; // 最小速度
  const maxSpeed = 0.2; // 最大速度（初始加载时较快）
  
  // 改用requestAnimationFrame实现更丝滑的动画
  const animate = (timestamp: number) => {
    // 计算帧间隔时间，保证不同帧率下的动画速度一致
    if (!lastTime) lastTime = timestamp;
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    
    // 未初始化时速度更快，初始化后速度平滑
    const speed = isInitialized.value ? minSpeed : maxSpeed;
    phase += speed * (deltaTime / 16); // 16ms为60fps的帧间隔
    
    if (!originalData.value.yData.length || !originalData.value.yData2.length) {
      animationTimer.value = requestAnimationFrame(animate);
      return;
    }
    
    // 优化波浪效果 - 使用更复杂的波形函数
    const newData1 = [];
    const newData2 = [];
    
    // 更多的中间点插值计算
    for (let i = 0; i < originalData.value.yData.length; i++) {
      // 基础值
      const baseVal1 = originalData.value.yData[i];
      const baseVal2 = originalData.value.yData2[i];
      
      // 计算安全的波浪振幅，确保不会导致负值
      // 振幅不超过基础值的15%，且最大不超过15
      const safeAmplitude1 = Math.min(baseVal1 * 0.15, 15);
      const safeAmplitude2 = Math.min(baseVal2 * 0.15, 15);
      
      // 使用复合正弦波和余弦波增强波浪效果，但限制波浪幅度
      const wave1 = Math.sin(i * 0.8 + phase) * safeAmplitude1 * 0.7 + 
                    Math.sin(i * 0.4 + phase * 1.5) * safeAmplitude1 * 0.3;
      const wave2 = Math.cos(i * 0.8 + phase + 1) * safeAmplitude2 * 0.7 + 
                    Math.cos(i * 0.4 + phase * 1.5 + 0.5) * safeAmplitude2 * 0.3;
      
      // 确保值不会低于原始值的50%（保持在可见正数范围内）
      const minVal1 = baseVal1 * 0.5;
      const minVal2 = baseVal2 * 0.5;
      
      const newVal1 = Math.max(minVal1, baseVal1 + wave1);
      const newVal2 = Math.max(minVal2, baseVal2 + wave2);
      
      newData1.push(newVal1);
      newData2.push(newVal2);
    }
    
    // 更新图表数据
    const chartOption = option.value as any;
    if (chartOption && chartOption.series) {
      chartOption.series[0].data = newData1;
      chartOption.series[1].data = newData2;
    }
    
    // 继续请求下一帧动画
    animationTimer.value = requestAnimationFrame(animate);
  };
  
  // 立即启动动画
  animationTimer.value = requestAnimationFrame(animate);
};

// 获取图表实例的引用，用于性能优化
const chartRef = (chart: any) => {
  chartInstance.value = chart;
};

onMounted(() => {
  // 页面加载后立即获取数据和启动动画
  getData();
});

onBeforeUnmount(() => {
  // 组件销毁前清除动画帧
  if (animationTimer.value) {
    cancelAnimationFrame(animationTimer.value);
    animationTimer.value = null;
  }
});
</script>

<template>
  <div class="centermap">
    <div class="maptitle">
      <div class="zuo"></div>
      <span class="titletext">实时流量检测</span> 
      <div class="you"></div>
    </div>
    <div class="mapwrap">
      <BorderBox13>
        <!-- right-top挪过来 -->
        <v-chart 
          class="chart" 
          :option="option" 
          v-if="JSON.stringify(option) != '{}'"
          @mounted="chartRef" 
        />
      </BorderBox13>
    </div>
  </div>
</template>

<style scoped lang="scss">
.centermap {
  margin-bottom: 30px;

  .maptitle {
    height: 60px;
    display: flex;
    justify-content: center;
    padding-top: 10px;
    box-sizing: border-box;

    .titletext {
      font-size: 28px;
      font-weight: 900;
      letter-spacing: 6px;
      background: linear-gradient(92deg, #0072ff 0%, #00eaff 48.8525390625%, #01aaff 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin: 0 10px;
    }

    .zuo,
    .you {
      background-size: 100% 100%;
      width: 29px;
      height: 20px;
      margin-top: 8px;
    }

    .zuo {
      background: url("@/assets/img/xiezuo.png") no-repeat;
    }

    .you {
      background: url("@/assets/img/xieyou.png") no-repeat;
    }
  }

  .mapwrap {
    height: 580px;
    width: 100%;
    // padding: 0 0 10px 0;
    box-sizing: border-box;
    position: relative;

    .quanguo {
      position: absolute;
      right: 20px;
      top: -46px;
      width: 80px;
      height: 28px;
      border: 1px solid #00eded;
      border-radius: 10px;
      color: #00f7f6;
      text-align: center;
      line-height: 26px;
      letter-spacing: 6px;
      cursor: pointer;
      box-shadow: 0 2px 4px rgba(0, 237, 237, 0.5), 0 0 6px rgba(0, 237, 237, 0.4);
      z-index: 10;
    }
  }
}
</style>
