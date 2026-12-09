// Sidebars of the Native and Desktop topics. Edit only the groups in this file.
// Groups are collapsed by default; Starlight opens the one that holds the current page.
const item = (label, slug) => ({ label, slug });
const group = (label, items, collapsed = true) => ({ label, collapsed, items });

const native = {
  label: 'Native Mobile',
  items: [
    group('Getting Started', [
      item('Introduction', 'native/overview'),
      item('Installation', 'native/installation'),
      item('Your First App', 'native/your-first-app'),
      item('Project Structure', 'native/project-structure'),
    ], false),
    group('Architecture', [
      item('Architecture', 'native/architecture'),
      item('State and Lifecycle', 'native/state-and-lifecycle'),
      item('Component Runtime', 'native/component-runtime'),
      item('Memoization and Rendering', 'native/memoization'),
      item('Global Store', 'native/global-store'),
      item('Visual DOM', 'native/visual-dom'),
      item('Platform Runtime', 'native/platform-runtime'),
      item('Protocol and Limits', 'native/protocol'),
      item('iOS Runtime and Host', 'native/ios-renderer'),
    ]),
    group('UI', [
      item('Components', 'native/components'),
      item('Layout and Views', 'native/components/layout-and-views'),
      item('Text, Input, and Controls', 'native/components/text-input-controls'),
      item('Scroll and Lists', 'native/components/scroll-and-lists'),
      item('Images and Cache', 'native/components/images-and-cache'),
      item('Video and Audio', 'native/components/video-and-audio'),
      item('Overlays and System UI', 'native/components/overlays-and-system-ui'),
      item('WebView', 'native/components/webview'),
      item('Navigation', 'native/navigation'),
      item('Forms and Validation', 'native/forms'),
    ]),
    group('Styling & Motion', [
      item('Styling', 'native/styling'),
      item('CSS Reference', 'native/css'),
      item('Responsive Layout', 'native/responsive-layout'),
      item('Safe Areas', 'native/safe-areas'),
      item('Keyboard and Sheets', 'native/keyboard-and-sheets'),
      item('Theming and Dark Mode', 'native/theming'),
      item('Appearance and Launch Screen', 'native/appearance'),
      item('Interaction and Motion', 'native/components/interaction-and-motion'),
      item('Gestures', 'native/gestures'),
      item('Animations', 'native/animations'),
      item('Gestures and Animation API', 'native/gestures-and-animation'),
      item('Accessibility', 'native/accessibility'),
    ]),
    group('Data & Device', [
      item('Storage', 'native/storage'),
      item('SQLite Database', 'native/database'),
      item('HTTP Networking', 'native/networking'),
      item('Files and Media', 'native/files-and-media'),
      item('Platform Capabilities', 'native/capabilities'),
      item('Permissions', 'native/permissions'),
      item('Notifications', 'native/notifications'),
      item('Location and Sensors', 'native/location-and-sensors'),
    ]),
    group('Plugins', [
      item('Plugin Catalog', 'native/plugin-catalog'),
      item('Writing Plugins', 'native/plugins'),
      item('Native Views', 'native/native-views'),
      item('Plugin Kit', 'packages/native-plugin-kit'),
      group('UI Kit', [
        item('PAM Native UI', 'packages/mobile-ui'),
        item('UI Component Reference', 'packages/native-ui-components'),
        item('UI 1.x Catalog', 'packages/mobile-ui-catalog'),
      ]),
      group('Media and Graphics', [
        item('Camera', 'packages/native-camera'),
        item('Media and Capture', 'packages/native-media'),
        item('Video', 'packages/native-video'),
        item('Media Editor', 'packages/native-media-editor'),
        item('Scanner', 'packages/native-scanner'),
        item('Canvas 2D', 'packages/native-canvas'),
        item('Charts', 'packages/native-charts'),
        item('Programmable GPU', 'packages/native-gpu'),
        item('Native 3D', 'packages/native-3d'),
      ]),
      group('Calls and Audio', [
        item('Calls', 'packages/native-calls'),
        item('WebRTC', 'packages/native-webrtc'),
        item('Audio', 'packages/native-audio'),
      ]),
      group('Device and System', [
        item('Bluetooth LE', 'packages/native-bluetooth'),
        item('NFC', 'packages/native-nfc'),
        item('Health', 'packages/native-health'),
        item('Maps', 'packages/native-maps'),
        item('Intents and Shortcuts', 'packages/native-intents'),
        item('Live Activities', 'packages/native-live-activities'),
        item('Widgets', 'packages/native-widgets'),
        item('Share Extension', 'packages/native-share-extension'),
      ]),
      group('Cloud, Commerce and Identity', [
        item('Auth and Secure Storage', 'packages/native-auth'),
        item('Payments', 'packages/native-payments'),
        item('Subscriptions', 'packages/native-subscriptions'),
        item('Firebase', 'packages/native-firebase'),
        item('Realtime WebSockets', 'packages/native-realtime'),
        item('Background Transfer', 'packages/native-background-transfer'),
      ]),
      group('Offline and Operations', [
        item('Nitro Data Layer', 'packages/native-nitro'),
        item('Offline Sync', 'packages/native-sync'),
        item('Laravel Sync', 'packages/native-laravel-sync'),
        item('Feature Flags', 'packages/native-feature-flags'),
        item('Observability', 'packages/native-observability'),
        item('DevTools Package', 'packages/native-devtools'),
        item('Testing Package', 'packages/native-testing'),
      ]),
    ]),
    group('Testing & Debugging', [
      item('Testing', 'native/testing'),
      item('Debugging', 'native/debugging'),
      item('Hot Reload', 'native/hot-reload'),
      item('DevTools', 'native/devtools'),
      item('Editor Setup', 'native/editor-tooling'),
      item('Performance', 'native/performance'),
    ]),
    group('Release', [
      item('Building and Signing', 'native/building-and-signing'),
      item('App Store Submission', 'native/app-store-submission'),
      item('Over-the-Air Updates', 'native/ota-updates'),
      item('Build Hygiene', 'native/build-hygiene'),
    ]),
    group('Reference', [
      item('PHP API Index', 'native/php-api-index'),
      item('Upgrading to 0.6', 'native/migration-0-6'),
    ]),
  ],
};

const desktop = {
  label: 'Desktop',
  items: [
    group('Getting Started', [
      item('Introduction', 'desktop/overview'),
      item('Installation', 'desktop/installation'),
      item('Your First App', 'desktop/quickstart'),
      item('Project Structure', 'desktop/project-structure'),
      item('Architecture', 'desktop/architecture'),
    ], false),
    group('Building Interfaces', [
      item('Components', 'desktop/components'),
      item('Templates', 'desktop/templates'),
      item('Styling', 'desktop/styling'),
      item('Layout', 'desktop/layout'),
      item('State and Lifecycle', 'desktop/state-and-lifecycle'),
      item('Navigation', 'desktop/navigation'),
      item('Lists', 'desktop/lists'),
      item('Forms and Input', 'desktop/forms'),
      item('Animation and Gestures', 'desktop/animation-and-gestures'),
      item('Media and Web', 'desktop/media-and-web'),
      item('Accessibility', 'desktop/accessibility'),
      item('Localization', 'desktop/localization'),
    ]),
    group('Desktop and System', [
      item('Windows, Menus and Tray', 'desktop/native-shell'),
      item('Storage and Files', 'desktop/storage'),
      item('SQLite', 'desktop/database'),
      item('HTTP and WebSockets', 'desktop/networking'),
      item('System Services', 'desktop/system-services'),
      item('Bundled Packages', 'desktop/packages'),
    ]),
    group('Testing and Debugging', [
      item('Debugging', 'desktop/debugging'),
      item('Testing', 'desktop/testing'),
      item('Performance', 'desktop/performance'),
    ]),
    group('Shipping', [
      item('Distribution', 'desktop/distribution'),
      item('Signed Updates', 'desktop/signed-updates'),
      item('Security', 'desktop/security'),
      item('Platforms and Compatibility', 'desktop/platforms'),
    ]),
    group('Upgrading and Comparison', [
      item('Migrating from 1.x', 'desktop/migrating-from-1x'),
      item('PAM Desktop vs Electron', 'desktop/electron-comparison'),
    ]),
  ],
};

export const nativeSidebar = native.items;
export const desktopSidebar = desktop.items;
export default [native, desktop];
