<script setup lang="ts">
import { ref, onMounted, inject, watch, type Ref, onBeforeUnmount } from "vue";
import { alarmNum } from "@/api";
import { graphic } from "echarts/core";
import { ElMessage } from "element-plus";
import BorderBox13 from "@/components/datav/border-box-13";

const option = ref({});
const uploadedData = inject<Ref<any[]>>('uploadedData');
const animationTimer = ref<number | null>(null);
const originalData = ref<{xData: any[], yData: any[], yData2: any[]}>({
  xData: [],
  yData: [],
  yData2: []
});

const getData = () => {
  // 如果有上传的数据，使用上传的数据
  if (uploadedData?.value) {
    // 只取前6个数据点
    const limitedData = uploadedData.value.slice(0, 6);
    const dates = limitedData.map((item: any) => item.createtime);
    const numOneValues = limitedData.map((item: any) => Number(item.numone) || 0);
    const numTwoValues = limitedData.map((item: any) => Number(item.numtwo) || 0);
    setOption(dates, numOneValues, numTwoValues);
    // 设置完数据后启动波浪动画
    startWaveAnimation();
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
          // 设置完数据后启动波浪动画
          startWaveAnimation();
        } else {
          ElMessage({
            message: res.msg,
            type: "warning",
          });
        }
      })
      .catch((err) => {
        ElMessage.error(err);
      });
  }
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
    // 添加动画相关配置
    animation: true,
    animationDuration: 1000,
    animationEasing: 'cubicInOut',
    series: [
      {
        data: yData,
        type: "line",
        smooth: true,
        symbol: "none", //去除点
        name: "1",
        color: "rgba(252,144,16,.7)",
        // 增强线条效果
        lineStyle: {
          width: 3,
          shadowColor: 'rgba(252,144,16,.5)',
          shadowBlur: 5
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
                offset: 1,
                color: "rgba(252,144,16,.0)",
              },
            ],
            false
          ),
        },
        // 移除标记点配置
      },
      {
        data: yData2,
        type: "line",
        smooth: true,
        symbol: "none", //去除点
        name: "2",
        color: "rgba(9,202,243,.7)",
        // 增强线条效果
        lineStyle: {
          width: 3,
          shadowColor: 'rgba(9,202,243,.5)',
          shadowBlur: 5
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
                offset: 1,
                color: "rgba(9,202,243,.0)",
              },
            ],
            false
          ),
        },
        // 移除标记点配置
      },
    ],
  };
};

// 创建波浪动画效果
const startWaveAnimation = () => {
  // 清除可能存在的之前的定时器
  if (animationTimer.value) {
    clearInterval(animationTimer.value);
  }
  
  let phase = 0;
  
  // 创建定时器实现波浪动画
  animationTimer.value = window.setInterval(() => {
    phase += 0.2; // 控制波浪速度
    
    if (!originalData.value.yData.length || !originalData.value.yData2.length) {
      return;
    }
    
    // 使用正弦函数给数据添加波动效果
    const newData1 = originalData.value.yData.map((val, idx) => {
      return val + Math.sin(idx + phase) * 20; // 振幅为20
    });
    
    const newData2 = originalData.value.yData2.map((val, idx) => {
      return val + Math.cos(idx + phase) * 20; // 使用余弦使两条线波浪错开
    });
    
    // 更新图表数据
    // 使用类型断言完全解决TypeScript错误
    const chartOption = option.value as any;
    if (chartOption && chartOption.series) {
      // 更新线条数据
      chartOption.series[0].data = newData1;
      chartOption.series[1].data = newData2;
      
      // 移除标记点更新逻辑
    }
  }, 150); // 每100毫秒更新一次，让动画更流畅
};

onMounted(() => {
  getData();
});

onBeforeUnmount(() => {
  // 组件销毁前清除定时器
  if (animationTimer.value) {
    clearInterval(animationTimer.value);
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
        <!-- <div class="quanguo" @click="getData('china')" v-if="code !== 'china'">中国</div>
        <v-chart
          class="chart"
          :option="option"
          ref="centerMapRef"
          @click="mapClick"
          v-if="JSON.stringify(option) != '{}'"
        /> -->

        <!-- right-top挪过来 -->
        <v-chart class="chart" :option="option" v-if="JSON.stringify(option) != '{}'" />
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
