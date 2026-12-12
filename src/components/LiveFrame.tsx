import { WebView, type WebViewMessageEvent } from 'react-native-webview';

export function LiveFrame({ html, onMessage }: { html: string; onMessage: (data: string) => void }) {
  return (
    <WebView
      originWhitelist={['*']}
      source={{ html }}
      onMessage={(event: WebViewMessageEvent) => onMessage(event.nativeEvent.data)}
      javaScriptEnabled
      setSupportMultipleWindows={false}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
