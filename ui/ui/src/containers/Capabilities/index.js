import React, { useEffect, useMemo, useState } from "react";
import { withRouter } from "react-router-dom";
import PropTypes from "prop-types";
import { ajax } from "rxjs/ajax";
import { combineLatest } from "rxjs";
import { catchError, filter, flatMap, tap } from "rxjs/operators";

import Highlight from "react-highlight";
import "highlight.js/styles/sunburst.css";
import Select from "react-select";
import BeatLoader from "react-spinners/BeatLoader";
import { useEventCallback } from "rxjs-hooks";
import Url from "url-parse";

import { StyledCapabilities } from "./style.css";

const code = (browser = "UNKNOWN", version = "", origin = "http://mercury-chrome-uri:4444") => {
    const url = new Url(origin);
    origin = window.location.protocol + "//" + window.location.hostname + (window.location.port == "" ? "" : ":4444");
    let optionsClass = "SpecificBrowserOptions";
    switch (browser) {
        case "UNKNOWN":
        case "chrome":
            optionsClass = "ChromeOptions";
            break;
        case "firefox":
            optionsClass = "FirefoxOptions";
            break;
        case "safari":
            optionsClass = "SafariOptions";
            break;
        case "MicrosoftEdge":
            optionsClass = "EdgeOptions";
            break;
    }

    return {
        curl: `curl -H'Content-Type: application/json' ${origin}/wd/hub/session -d'{
    "capabilities": {
        "alwaysMatch": {
            "browserName": "${browser != "UNKNOWN" ? browser : "chrome"}",
            ${version == "" ? "" : '"browserVersion": "' + version + '",'}
            "mercury-chrome:options": {
                "name": "Session started using curl command...",
                "sessionTimeout": "1m"
            }
        }
    }
}'
`,
        java: `${optionsClass} options = new ${optionsClass}();
${version != "" ? 'options.setCapability("browserVersion", "' + version + '");' : ""}
options.setCapability("mercury-chrome:options", new HashMap<String, Object>() {{
    put("name", "Test badge...");
    put("sessionTimeout", "15m");
}});
RemoteWebDriver driver = new RemoteWebDriver(new URL("${origin}/wd/hub"), options);
`,
        go: `// import "github.com/tebeka/selenium"

caps := selenium.Capabilities{
    "browserName": "${browser != "UNKNOWN" ? browser : "chrome"}",
    "browserVersion": "${version}",
    "mercury-chrome:options": map[string]interface{}{
        "name": "Test badge...",
        "sessionTimeout": "5m",
    },
}

driver, err := selenium.NewRemote(caps, "${origin}/wd/hub")
if err != nil {
    t.Errorf("starting browser: %v", err)
}
defer driver.Quit()
`,
        javascript: `var webdriverio = require('webdriverio');

var options = {
    hostname: '${window.location.hostname}',
    port: 4444,
    protocol: '${window.location.protocol == "https:" ? "https" : "http"}',
    capabilities: {
        browserName: '${browser != "UNKNOWN" ? browser : "chrome"}',
        browserVersion: '${version}',
        'mercury-chrome:options': {
            enableVideo: false
        }
    }
};
var client = webdriverio.remote(options);
`,
        python: `from selenium import webdriver

capabilities = {
    "browserName": "${browser != "UNKNOWN" ? browser : "chrome"}",
    "browserVersion": "${version}",
    "mercury-chrome:options": {
        "enableVideo": False
    }
}

driver = webdriver.Remote(
    command_executor="${origin}/wd/hub",
    desired_capabilities=capabilities)
`,
        ruby: `caps = Selenium::WebDriver::Remote::Capabilities.new
browserName: '${browser != "UNKNOWN" ? browser : "chrome"}',
caps["browserVersion"] = "${version}"

driver = Selenium::WebDriver.for(:remote,
  :url => "${origin}/wd/hub",
  :desired_capabilities => caps)
`,
        PHP: `$web_driver = RemoteWebDriver::create("${origin}/wd/hub",
array("browserName"=>"${browser != "UNKNOWN" ? browser : "chrome"}", "browserVersion"=>"${version}")
);
`,
        "C#": `${optionsClass} options = new ${optionsClass}();
${version != "" ? 'options.BrowserVersion = "' + version + '";' : ""}
options.AddAdditionalOption("mercury-chrome:options", new Dictionary<string, object> {
    ["name"] = "Test badge...",
    ["sessionTimeout"] = "15m",
});
IWebDriver driver = new RemoteWebDriver(new Uri("${origin}/wd/hub"), options);
`,
    };
};

export const sessionIdFrom = ({ response }) => {
    return response.sessionId || (response.value && response.value.sessionId) || "";
};

const Capabilities = ({ browsers = {}, origin, history, compact = false }) => {
    const [browser, onBrowserChange] = useState({});
    const [lang, onLanguageChange] = useState("curl");
    const [showExamples, setShowExamples] = useState(!compact);

    const available = useMemo(() => {
        return [].concat(
            ...Object.keys(browsers)
                .sort()
                .map((name) =>
                    Object.keys(browsers[name])
                        .sort((a, b) => (a > b ? -1 : 1))
                        .map((version) => {
                            return {
                                value: `${name}_${version}`,
                                label: `${name}: ${version}`,
                                name,
                                version,
                            };
                        })
                )
        );
    }, [browsers]);

    useEffect(() => {
        if (!browser.value && available.length) {
            onBrowserChange(available[0]);
        }
    }, [available, browser.value]);

    const { name, version, value } = browser || {};
    const caps = code(name, version, origin);

    return (
        <StyledCapabilities className={compact ? "compact" : ""}>
            <div className="quick-launch">
                <div className="quick-launch-header">
                    <h2>Quick Session</h2>
                    <p>Pick browser and launch in one click.</p>
                </div>

                <div className="setup">
                    <Select
                        className="capabilities-browser-select"
                        name="browsers"
                        value={available.find((item) => item.value === value)}
                        options={available}
                        onChange={(nextBrowser) => onBrowserChange(nextBrowser)}
                        placeholder="Select browser..."
                        isLoading={!origin}
                        clearable={false}
                        noResultsText="No browser information"
                    />
                    <Launch browser={browser} history={history} compact={compact} />
                </div>

                {compact ? (
                    <button className="open-advanced" onClick={() => history.push("/capabilities")}>
                        Advanced capabilities
                    </button>
                ) : null}
            </div>

            {!compact ? (
                <>
                    <div className="examples-head">
                        <h3>Code Examples</h3>
                        <button onClick={() => setShowExamples(!showExamples)}>{showExamples ? "Hide" : "Show"}</button>
                    </div>

                    {!showExamples ? null : (
                        <div className="examples-layout">
                            <div className="lang-selector">
                                <div className="capabilities-langs">
                                    {Object.keys(caps).map((next) => (
                                        <div
                                            key={next}
                                            className={`capabilities-lang ${next === lang && "capabilities-lang_active"}`}
                                            onClick={() => onLanguageChange(next)}
                                        >
                                            {next}
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <Highlight className={lang}>{caps[lang]}</Highlight>
                        </div>
                    )}
                </>
            ) : null}
        </StyledCapabilities>
    );
};

const Launch = ({ browser: { name, version }, history, compact }) => {
    const defaultAdditionalCaps = { operaOptions: { binary: "/usr/bin/opera" } };

    const [loading, onLoading] = useState(false);
    const [error, onError] = useState("");
    const [sessionName, setSessionName] = useState("Manual session");
    const [sessionTimeout, setSessionTimeout] = useState("60m");
    const [useMoreCaps, toggleMoreCaps] = useState(false);
    const [moreCapsError, onMoreCapsError] = useState(false);
    const [moreCaps, setMoreCaps] = useState(JSON.stringify(defaultAdditionalCaps));

    const [createSession] = useEventCallback(
        (event$, inputs$) =>
            combineLatest(event$, inputs$).pipe(
                tap(() => {
                    onError("");
                    onLoading(true);
                }),
                flatMap(
                    ([
                        _,
                        [name, version, history, useMoreCaps, moreCapsError, moreCaps, sessionName, sessionTimeout],
                    ]) => {
                        let desiredCapabilities = {
                            browserName: `${name}`,
                            version: `${version}`,
                            enableVNC: true,
                            labels: { manual: "true" },
                            sessionTimeout,
                            name: sessionName || "Manual session",
                        };
                        let mercuryOptions = {
                            enableVNC: true,
                            sessionTimeout,
                            labels: { manual: "true" },
                            name: sessionName || "Manual session",
                        };

                        if (useMoreCaps && !moreCapsError) {
                            const additionalCaps = JSON.parse(moreCaps);
                            desiredCapabilities = Object.assign(desiredCapabilities, additionalCaps);
                            mercuryOptions = Object.assign(mercuryOptions, additionalCaps);
                        }

                        return ajax({
                            url: "/wd/hub/session",
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                            },
                            timeout: 300000,
                            body: {
                                desiredCapabilities,
                                capabilities: {
                                    alwaysMatch: {
                                        browserName: `${name}`,
                                        browserVersion: `${version}`,
                                        "mercury-chrome:options": mercuryOptions,
                                    },
                                    firstMatch: [{}],
                                },
                            },
                        }).pipe(
                            filter(({ status }) => status === 200),
                            tap((res) => history.push(`/sessions/${sessionIdFrom(res)}`))
                        );
                    }
                ),
                catchError((err, caught) => {
                    console.error("Can't start session manually", err);
                    onError(err.message || "Could not create session");
                    onLoading(false);
                    return caught;
                })
            ),
        [name, version, history],
        [name, version, history, useMoreCaps, moreCapsError, moreCaps, sessionName, sessionTimeout]
    );

    const onTextareaUpdate = (e) => {
        setMoreCaps(e.target.value);
        try {
            JSON.parse(e.target.value);
            onMoreCapsError(false);
        } catch (e) {
            onMoreCapsError(e);
        }
    };

    return (
        <div className="launch-form">
            <div className="launch-row">
                <input
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    className="launch-input"
                    placeholder="Session name"
                />
                <input
                    value={sessionTimeout}
                    onChange={(e) => setSessionTimeout(e.target.value)}
                    className="launch-input timeout"
                    placeholder="Timeout"
                />
            </div>

            <button
                onClick={createSession}
                disabled={!name || loading}
                className={`new-session disabled-${!name || loading} error-${!!error}`}
                onMouseLeave={() => onError("")}
                title={error}
            >
                {loading ? <BeatLoader size={3} color={"#fff"} /> : `Create Session`}
            </button>

            <div className="error-text">{error || ""}</div>

            {!compact && !name ? null : compact ? null : (
                <button onClick={() => toggleMoreCaps(!useMoreCaps)} className={"new-session-more-capabilities"}>
                    More capabilities
                </button>
            )}
            {!useMoreCaps || compact ? null : (
                <textarea
                    spellCheck={false}
                    rows={7}
                    onChange={onTextareaUpdate}
                    className={`more-capabilities error-${!!moreCapsError}`}
                    defaultValue={JSON.stringify(defaultAdditionalCaps, null, 2)}
                />
            )}
        </div>
    );
};

Capabilities.propTypes = {
    browsers: PropTypes.object,
    origin: PropTypes.string,
    compact: PropTypes.bool,
};

export default withRouter(Capabilities);
