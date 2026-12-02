<!-- 布局内容 -->
<template>
  <div class="layout-content" :class="{ 'overflow-auto': isFullPage }" :style="containerStyle">
    <div id="app-content-header">
      <!-- 节日滚动 -->
      <ArtFestivalTextScroll v-if="!isFullPage" />

      <!-- 路由信息调试 -->
      <div
        v-if="isOpenRouteInfo === 'true'"
        class="px-2 py-1.5 mb-3 text-sm text-g-500 bg-g-200 border-full-d rounded-md"
      >
        router meta：{{ route.meta }}
      </div>
    </div>

    <div class="grid grid-cols-1">
      <RouterView v-slot="{ Component, route }">
        <template v-for="path in cachePaths" :key="path">
          <Transition
            v-if="refreshingPath !== path"
            :name="showTransitionMask ? '' : actualTransition"
            mode="out-in"
            appear
          >
            <KeepAlive :max="path ? 1 : 10">
              <component
                v-if="route.meta.keepAlive && activeCache === path"
                :is="Component"
                :key="route.path"
                class="art-page-view col-start-1 row-start-1"
                :style="contentStyle"
              />
            </KeepAlive>
          </Transition>
        </template>
        <Transition
          v-if="refreshingPath === undefined"
          :name="showTransitionMask ? '' : actualTransition"
          mode="out-in"
          appear
        >
          <component
            v-if="!route.meta.keepAlive"
            :is="Component"
            :key="route.path"
            class="art-page-view col-start-1 row-start-1"
            :style="contentStyle"
          />
        </Transition>
      </RouterView>
    </div>

    <!-- 全屏页面切换过渡遮罩（用于提升页面切换视觉体验） -->
    <Teleport to="body">
      <div
        v-show="showTransitionMask"
        class="fixed top-0 left-0 z-[2000] w-screen h-screen pointer-events-none bg-box"
      />
    </Teleport>
  </div>
</template>
<script setup lang="ts">
  import type { CSSProperties } from 'vue'
  import { useRoute } from 'vue-router'
  import { useAutoLayoutHeight } from '@/hooks/core/useLayoutHeight'
  import { useSettingStore } from '@/store/modules/setting'
  import { useWorktabStore } from '@/store/modules/worktab'

  defineOptions({ name: 'ArtPageContent' })

  const route = useRoute()
  const { containerMinHeight } = useAutoLayoutHeight()
  const { pageTransition, containerWidth, refresh } = storeToRefs(useSettingStore())
  const { opened } = storeToRefs(useWorktabStore())

  // 每个已打开的缓存标签持有自己的页面；未使用标签栏的路由沿用普通路由缓存。
  const cachePaths = computed(() => [
    '',
    ...opened.value.filter((tab) => tab.keepAlive).map((tab) => tab.path)
  ])
  const activeCache = ref('')
  watch(
    () => route.path,
    (path) => {
      activeCache.value = cachePaths.value.includes(path) ? path : ''
    },
    { immediate: true }
  )
  const refreshingPath = ref<string>()
  const isOpenRouteInfo = import.meta.env.VITE_OPEN_ROUTE_INFO
  const showTransitionMask = ref(false)

  // 标记是否是首次加载（浏览器刷新）
  const isFirstLoad = ref(true)

  // 检查当前路由是否需要使用无基础布局模式
  const isFullPage = computed(() => route.matched.some((r) => r.meta?.isFullPage))
  const prevIsFullPage = ref(isFullPage.value)

  // 切换动画名称：首次加载、从全屏返回时不使用动画
  const actualTransition = computed(() => {
    if (isFirstLoad.value) return ''
    if (prevIsFullPage.value && !isFullPage.value) return ''
    return pageTransition.value
  })

  // 监听全屏状态变化，显示过渡遮罩
  watch(isFullPage, (val, oldVal) => {
    if (val !== oldVal) {
      showTransitionMask.value = true
      // 延迟隐藏遮罩，给足时间让页面完成切换
      setTimeout(() => {
        showTransitionMask.value = false
      }, 50)
    }

    nextTick(() => {
      prevIsFullPage.value = val
    })
  })

  const containerStyle = computed((): CSSProperties =>
    isFullPage.value
      ? {
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          zIndex: 2500,
          background: 'var(--default-bg-color)'
        }
      : {
          maxWidth: containerWidth.value
        }
  )

  const contentStyle = computed((): CSSProperties => ({
    minHeight: containerMinHeight.value
  }))

  watch(refresh, async () => {
    refreshingPath.value = activeCache.value
    await nextTick()
    refreshingPath.value = undefined
  })

  // 组件挂载后标记首次加载完成
  onMounted(() => {
    // 延迟一帧，确保首次渲染完成
    nextTick(() => {
      isFirstLoad.value = false
    })
  })
</script>
