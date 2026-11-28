import {defineConfig,devices} from '@playwright/test'
export default defineConfig({
 testDir:'tests', workers:1, timeout:90000,
 use:{baseURL:'http://127.0.0.1:4321',launchOptions:{args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}},
 projects:[
 {name:'desktop',use:{viewport:{width:1440,height:900}}},
 {name:'phone',use:{...devices['Pixel 7'],defaultBrowserType:'chromium'}}
 ],
 webServer:{command:'python3 -m http.server 4321 --bind 127.0.0.1 --directory out',url:'http://127.0.0.1:4321',reuseExistingServer:!process.env.CI}
})
