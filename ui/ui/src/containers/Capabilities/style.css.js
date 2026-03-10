import styled from "styled-components";

const borderLangsColor = "#263341";
const borderSectionColor = "#253141";
const unselectedColor = "#2f6f9e";
const selectedColor = "#56b6ff";
const errorColor = "#ff6e59";
const grayColor = "#9ab0c4";
const cardBg = "#1b2530";
const cardBgSecondary = "#121a22";
const pageBg = "#101720";
const selectBgColor = "#223041";

export const StyledCapabilities = styled.div`
    width: 100%;
    box-sizing: border-box;
    padding: 24px;
    background: radial-gradient(circle at top left, #132131 0%, ${pageBg} 60%);

    .quick-launch {
        background: linear-gradient(145deg, ${cardBg} 0%, ${cardBgSecondary} 100%);
        border: 1px solid ${borderSectionColor};
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 15px 40px rgba(0, 0, 0, 0.25);
    }

    .quick-launch-header h2 {
        margin: 0;
        color: #f3f8ff;
        font-size: 22px;
        letter-spacing: 0.5px;
    }

    .quick-launch-header p {
        margin: 8px 0 0;
        color: ${grayColor};
    }

    .setup {
        margin-top: 16px;
    }

    .Select-control {
        background-color: ${selectBgColor};
        border-radius: 8px;
        border: 1px solid ${borderSectionColor};
        color: #fff;
        min-height: 38px;
    }

    .Select-placeholder,
    .Select-value-label {
        color: #e6edf3 !important;
    }

    .Select-menu-outer {
        background-color: ${selectBgColor};
        border-color: ${borderSectionColor};
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.25);
    }

    .Select-option {
        background-color: ${selectBgColor};
        color: #d5e3f1;
    }

    .Select-option.is-selected,
    .Select-option.is-focused {
        background-color: #2a3b4f;
        color: ${selectedColor};
    }

    .launch-form {
        margin-top: 12px;
    }

    .launch-row {
        display: flex;
        gap: 8px;
        margin-bottom: 10px;
    }

    .launch-input {
        flex: 1;
        border-radius: 8px;
        border: 1px solid ${borderSectionColor};
        background: #1f2b38;
        color: #ecf3fb;
        padding: 10px 12px;
        outline: none;
    }

    .launch-input.timeout {
        max-width: 120px;
    }

    .new-session {
        height: 40px;
        width: 100%;
        border: 1px solid ${unselectedColor};
        border-radius: 8px;
        background: linear-gradient(120deg, #27455e 0%, #2f6f9e 100%);
        color: #f5fbff;
        font-size: 14px;
        font-weight: 600;
        outline: none;
        cursor: pointer;
        letter-spacing: 0.4px;

        &:hover {
            filter: brightness(1.08);
        }

        &.disabled-true {
            border-color: ${borderLangsColor};
            background: #243241;
            color: ${grayColor};
            cursor: default;
            filter: none;
        }

        &.error-true {
            border-color: ${errorColor};
            color: ${errorColor};
        }
    }

    .error-text {
        min-height: 18px;
        color: ${errorColor};
        font-size: 12px;
        margin-top: 4px;
    }

    .new-session-more-capabilities,
    .open-advanced,
    .examples-head button {
        background: transparent;
        border: 1px solid ${borderSectionColor};
        border-radius: 8px;
        color: ${grayColor};
        padding: 8px 10px;
        margin-top: 8px;
        cursor: pointer;
    }

    textarea.more-capabilities {
        border: 1px solid ${unselectedColor};
        border-radius: 8px;
        background-color: #182430;
        color: ${selectedColor};
        font-size: 13px;
        font-family: "Source Code Pro", Menlo, Monaco, Consolas, "Courier New", monospace;
        outline: none;
        padding: 8px;
        resize: vertical;
        width: 100%;
        box-sizing: border-box;
        margin-top: 10px;

        &.error-true {
            border-color: ${errorColor};
            color: ${errorColor};
        }
    }

    .examples-head {
        margin-top: 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    .examples-head h3 {
        margin: 0;
        color: #dbe8f4;
        font-size: 16px;
    }

    .examples-layout {
        margin-top: 12px;
        display: flex;
        gap: 16px;
        align-items: flex-start;
    }

    .lang-selector {
        min-width: 110px;
    }

    &.compact {
        padding: 0;
        background: transparent;
    }

    &.compact .quick-launch {
        box-shadow: none;
        border-radius: 10px;
        padding: 14px;
    }

    @media (max-width: 980px) {
        padding: 14px;

        .examples-layout {
            flex-direction: column;
        }

        .launch-row {
            flex-direction: column;
        }

        .launch-input.timeout {
            max-width: none;
        }
    }

    pre.hljs,
    code.hljs {
        font-family: "Source Code Pro", Menlo, Monaco, Consolas, "Courier New", monospace;
        font-size: 13px;
        line-height: 1.2;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        background: inherit;
    }

    .capabilities-langs {
        height: 100%;
        display: flex;
        flex-wrap: wrap;
        flex-direction: column;
    }

    .capabilities-lang {
        color: #d5e3f1;
        padding: 10px;
        text-transform: capitalize;
        line-height: 20px;
        border-left: 3px solid ${borderLangsColor};
        cursor: pointer;
        transition: border-color 0.2s ease-out 0s;
        min-width: 80px;

        &_active {
            border-left-color: ${selectedColor};
            color: #fff;
        }
    }
`;
