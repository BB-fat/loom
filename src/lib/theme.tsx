import React, { PropsWithChildren, useMemo } from "react";
import { ConfigProvider, theme as antdTheme, ThemeConfig } from "antd";

const baseTheme: ThemeConfig = {
  token: {
    colorPrimary: "#7c3aed",
    colorInfo: "#4f46e5",
    borderRadius: 8,
    fontSize: 12,
  },
  components: {
    Button: {
      // 让小号按钮具备更小的高度，用于登录按钮
      controlHeightSM: 20,
      // 统一使用胶囊形圆角
      borderRadius: 9999,
    },
  },
  algorithm: antdTheme.defaultAlgorithm,
};

export type ThemeProviderProps = PropsWithChildren<{
  theme?: ThemeConfig;
}>;

export function ThemeProvider({ children, theme }: ThemeProviderProps) {
  const mergedTheme = useMemo<ThemeConfig>(() => {
    if (!theme) return baseTheme;
    return {
      ...baseTheme,
      ...theme,
      token: { ...baseTheme.token, ...theme.token },
    } as ThemeConfig;
  }, [theme]);

  return <ConfigProvider theme={mergedTheme}>{children}</ConfigProvider>;
}

export default ThemeProvider;
