import { createElement, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';

export function LiveFrame({ html, onMessage }: { html: string; onMessage: (data: string) => void }) {
  const [height, setHeight] = useState(360);
  const handler = useRef(onMessage);
  handler.current = onMessage;
  useLayoutEffect(() => {
    const listener = (event: MessageEvent) => {
      if (typeof event.data === 'string') handler.current(event.data);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, []);

  return (
    <View style={{ flex: 1, minHeight: 0 }} onLayout={(event) => setHeight(Math.max(120, event.nativeEvent.layout.height))}>
      {createElement('iframe', {
        title: 'VibeCode preview',
        srcDoc: html,
        sandbox: 'allow-scripts',
        style: { border: '0', width: '100%', height, background: '#07080f', display: 'block' },
      })}
    </View>
  );
}
