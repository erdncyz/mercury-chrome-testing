import styled, { createGlobalStyle } from "styled-components";

const bgColor = "#eef3f8";

export const GlobalStyle = createGlobalStyle`
html,
  body {
  margin: 0;
  padding: 0;
  width: 100%; //fallback
  width: 100vw;
  height: 100%; //fallback
  height: 100vh;
  min-height: 100vh;
  min-width: 100vw;
  overflow: auto;
}

body {
  font-size: 14px;
  font-family: "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif;
  margin: 0 auto;
  background: ${bgColor};
  color: #1f2d3d;
  font-weight: 400;
}
`;

export const StyledViewport = styled.div`
    display: flex;
    flex-direction: column;
`;

export const StyledTopBar = styled.div`
    display: block;
`;
