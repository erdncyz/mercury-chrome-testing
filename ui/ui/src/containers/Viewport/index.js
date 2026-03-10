import React, { useEffect, useMemo, useState } from "react";
import { HashRouter as Router, Route } from "react-router-dom";
import styled from "styled-components";

import { GlobalStyle, StyledViewport } from "./styles.css";
import Session from "../../components/Session";

const flattenBrowsers = (allBrowsers = {}) => {
    return Object.keys(allBrowsers)
        .sort()
        .flatMap((name) =>
            Object.keys(allBrowsers[name] || {})
                .sort((a, b) => (a > b ? -1 : 1))
                .map((version) => ({
                    key: `${name}_${version}`,
                    name,
                    version,
                    label: `${name} ${version}`,
                }))
        );
};

const sessionIdFrom = (payload) => {
    return payload.sessionId || (payload.value && payload.value.sessionId) || "";
};

const sessionErrorFrom = (payload) => {
    const message =
        (payload && payload.value && payload.value.message) ||
        (payload && payload.value && payload.value.error) ||
        (payload && payload.message) ||
        "";

    if (message === "Requested environment is not available") {
        return "Requested environment is not available. Backend may be running with -disable-docker or missing driver configuration.";
    }

    return message;
};

const Viewport = () => {
    const [data, setData] = useState({
        state: {},
        sessions: {},
        origin: "http://localhost:4444",
        version: "unknown",
    });
    const [loading, setLoading] = useState(true);
    const [online, setOnline] = useState(false);
    const [error, setError] = useState("");

    const [selectedBrowser, setSelectedBrowser] = useState("");
    const [sessionName, setSessionName] = useState("Manual session");
    const [sessionTimeout, setSessionTimeout] = useState("60m");
    const [launching, setLaunching] = useState(false);
    const [launchError, setLaunchError] = useState("");
    const [openExample, setOpenExample] = useState("");

    const browserOptions = useMemo(() => flattenBrowsers(data.state.browsers), [data.state.browsers]);

    useEffect(() => {
        if (!selectedBrowser && browserOptions.length) {
            setSelectedBrowser(browserOptions[0].key);
        }
    }, [browserOptions, selectedBrowser]);

    useEffect(() => {
        let mounted = true;

        const load = async () => {
            try {
                const res = await fetch("/status");
                const json = await res.json();
                if (!mounted) {
                    return;
                }
                setData(json);
                setOnline(true);
                setError("");
            } catch (e) {
                if (!mounted) {
                    return;
                }
                setOnline(false);
                setError("No backend connection. Please check the Mercury service.");
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        load();
        const timer = setInterval(load, 3000);

        return () => {
            mounted = false;
            clearInterval(timer);
        };
    }, []);

    const selected = browserOptions.find((item) => item.key === selectedBrowser);
    const webdriverUrl = `${window.location.protocol}//${window.location.host}/wd/hub`;

    const launchSession = async () => {
        if (!selected || launching) {
            return;
        }

        setLaunchError("");
        setLaunching(true);

        try {
            const mercuryOptions = {
                enableVNC: true,
                sessionTimeout,
                labels: { manual: "true" },
                name: sessionName || "Manual session",
            };

            const body = {
                desiredCapabilities: {
                    browserName: selected.name,
                    version: selected.version,
                    enableVNC: true,
                    labels: { manual: "true" },
                    sessionTimeout,
                    name: sessionName || "Manual session",
                },
                capabilities: {
                    alwaysMatch: {
                        browserName: selected.name,
                        browserVersion: selected.version,
                        "mercury-chrome:options": mercuryOptions,
                    },
                    firstMatch: [{}],
                },
            };

            const response = await fetch("/wd/hub/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });

            let payload = {};
            try {
                payload = await response.json();
            } catch (_) {
                payload = {};
            }

            if (!response.ok) {
                throw new Error(sessionErrorFrom(payload) || `Session creation failed (${response.status})`);
            }

            const id = sessionIdFrom(payload);
            if (!id) {
                throw new Error(sessionErrorFrom(payload) || "Session could not be created");
            }
            window.location.hash = `#/sessions/${id}`;
        } catch (e) {
            setLaunchError(e.message || "Session creation error");
        } finally {
            setLaunching(false);
        }
    };

    const remoteExamples = useMemo(() => {
        if (!selected) {
            return [
                {
                    key: "json",
                    title: "JSON",
                    content: "Capability examples are shown when a browser is selected.",
                },
            ];
        }

        const browserName = selected.name;
        const browserVersion = selected.version;

        return [
            {
                key: "json",
                title: "JSON",
                content: `{
    "capabilities": {
        "alwaysMatch": {
            "browserName": "${browserName}",
            "browserVersion": "${browserVersion}",
            "mercury-chrome:options": {
                "name": "Remote run",
                "sessionTimeout": "${sessionTimeout}"
            }
        }
    }
}`,
            },
            {
                key: "curl",
                title: "cURL",
                content: `curl -X POST "${webdriverUrl}/session" \\
    -H "Content-Type: application/json" \\
    -d '{
        "capabilities": {
            "alwaysMatch": {
                "browserName": "${browserName}",
                "browserVersion": "${browserVersion}",
                "mercury-chrome:options": {
                    "name": "Remote run",
                    "sessionTimeout": "${sessionTimeout}"
                }
            }
        }
    }'`,
            },
            {
                key: "java",
                title: "Java",
                content: `ChromeOptions options = new ChromeOptions();
options.setCapability("browserName", "${browserName}");
options.setCapability("browserVersion", "${browserVersion}");
options.setCapability("mercury-chrome:options", Map.of(
        "name", "Remote run",
        "sessionTimeout", "${sessionTimeout}"
));
RemoteWebDriver driver = new RemoteWebDriver(new URL("${webdriverUrl}"), options);`,
            },
            {
                key: "python",
                title: "Python",
                content: `from selenium import webdriver

caps = {
        "browserName": "${browserName}",
        "browserVersion": "${browserVersion}",
        "mercury-chrome:options": {
                "name": "Remote run",
                "sessionTimeout": "${sessionTimeout}"
        }
}

driver = webdriver.Remote(command_executor="${webdriverUrl}", desired_capabilities=caps)`,
            },
            {
                key: "js",
                title: "JavaScript (WebdriverIO)",
                content: `const client = await webdriverio.remote({
    protocol: "${window.location.protocol.replace(":", "")}",
    hostname: "${window.location.hostname}",
    port: ${window.location.port || "8080"},
    path: "/wd/hub",
    capabilities: {
        browserName: "${browserName}",
        browserVersion: "${browserVersion}",
        "mercury-chrome:options": {
            name: "Remote run",
            sessionTimeout: "${sessionTimeout}"
        }
    }
});`,
            },
            {
                key: "csharp",
                title: "C#",
                content: `var options = new ChromeOptions();
options.BrowserVersion = "${browserVersion}";
options.AddAdditionalOption("mercury-chrome:options", new Dictionary<string, object>
{
        ["name"] = "Remote run",
        ["sessionTimeout"] = "${sessionTimeout}"
});
var driver = new RemoteWebDriver(new Uri("${webdriverUrl}"), options);`,
            },
            {
                key: "ruby",
                title: "Ruby",
                content: `caps = Selenium::WebDriver::Remote::Capabilities.new(
    browserName: "${browserName}",
    browserVersion: "${browserVersion}",
    "mercury-chrome:options" => {
        "name" => "Remote run",
        "sessionTimeout" => "${sessionTimeout}"
    }
)

driver = Selenium::WebDriver.for(:remote, url: "${webdriverUrl}", desired_capabilities: caps)`,
            },
            {
                key: "go",
                title: "Go",
                content: `caps := selenium.Capabilities{
    "browserName": "${browserName}",
    "browserVersion": "${browserVersion}",
    "mercury-chrome:options": map[string]interface{}{
        "name": "Remote run",
        "sessionTimeout": "${sessionTimeout}",
    },
}

driver, err := selenium.NewRemote(caps, "${webdriverUrl}")`,
            },
        ];
    }, [selected, sessionTimeout, webdriverUrl]);

    return (
        <>
            <GlobalStyle />
            <Router>
                <StyledViewport>
                    <Route
                        exact={true}
                        path="/"
                        render={() => (
                            <Page>
                                <Header>
                                    <div>
                                        <h1>Mercury Browser Testing</h1>
                                        <p>Developed by Erdinç Yılmaz</p>
                                    </div>
                                    <Badge className={online ? "ok" : "err"}>{online ? "ONLINE" : "OFFLINE"}</Badge>
                                </Header>

                                {error ? <ErrorBox>{error}</ErrorBox> : null}

                                <StatsGrid>
                                    <StatCard>
                                        <span>Total</span>
                                        <strong>{data.state.total ?? "-"}</strong>
                                    </StatCard>
                                    <StatCard>
                                        <span>Running</span>
                                        <strong>{data.state.used ?? "-"}</strong>
                                    </StatCard>
                                    <StatCard>
                                        <span>Pending</span>
                                        <strong>{data.state.pending ?? "-"}</strong>
                                    </StatCard>
                                    <StatCard>
                                        <span>Queued</span>
                                        <strong>{data.state.queued ?? "-"}</strong>
                                    </StatCard>
                                </StatsGrid>

                                <SectionGrid>
                                    <Card>
                                        <h2>Manual Start</h2>
                                        <p>Select a browser, enter a name and timeout, then start.</p>

                                        <label>Browser</label>
                                        <select
                                            value={selectedBrowser}
                                            onChange={(e) => setSelectedBrowser(e.target.value)}
                                            disabled={!browserOptions.length}
                                        >
                                            {!browserOptions.length ? <option>No browser</option> : null}
                                            {browserOptions.map((item) => (
                                                <option key={item.key} value={item.key}>
                                                    {item.label}
                                                </option>
                                            ))}
                                        </select>

                                        <label>Session Name</label>
                                        <input
                                            value={sessionName}
                                            onChange={(e) => setSessionName(e.target.value)}
                                            placeholder="Smoke test"
                                        />

                                        <label>Timeout</label>
                                        <input
                                            value={sessionTimeout}
                                            onChange={(e) => setSessionTimeout(e.target.value)}
                                            placeholder="60m"
                                        />

                                        <PrimaryButton
                                            disabled={!selected || launching || !online}
                                            onClick={launchSession}
                                        >
                                            {launching ? "Launching..." : "Create Session"}
                                        </PrimaryButton>

                                        {launchError ? <InlineError>{launchError}</InlineError> : null}
                                    </Card>

                                    <Card>
                                        <h2>Remote Connect</h2>
                                        <p>Capability examples. Expand any language and use it.</p>

                                        <label>WebDriver URL</label>
                                        <Readonly>{webdriverUrl}</Readonly>

                                        <label>Capabilities Examples</label>
                                        {remoteExamples.map((example) => (
                                            <AccordionItem key={example.key}>
                                                <AccordionHeader
                                                    type="button"
                                                    onClick={() =>
                                                        setOpenExample(openExample === example.key ? "" : example.key)
                                                    }
                                                >
                                                    <span>{example.title}</span>
                                                    <strong>{openExample === example.key ? "-" : "+"}</strong>
                                                </AccordionHeader>
                                                {openExample === example.key ? <Pre>{example.content}</Pre> : null}
                                            </AccordionItem>
                                        ))}
                                    </Card>
                                </SectionGrid>

                                <Card>
                                    <h2>Active Sessions</h2>
                                    <p>List of running sessions</p>
                                    <SessionTable>
                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>Browser</th>
                                                <th>Version</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {Object.keys(data.sessions || {}).length === 0 ? (
                                                <tr>
                                                    <td colSpan={4}>No active sessions</td>
                                                </tr>
                                            ) : (
                                                Object.keys(data.sessions).map((id) => {
                                                    const s = data.sessions[id];
                                                    return (
                                                        <tr key={id}>
                                                            <td>{id.slice(0, 16)}...</td>
                                                            <td>{s.caps && s.caps.Name ? s.caps.Name : "-"}</td>
                                                            <td>{s.caps && s.caps.Version ? s.caps.Version : "-"}</td>
                                                            <td>
                                                                <a href={`#/sessions/${id}`}>Open</a>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </SessionTable>
                                </Card>

                                <FooterText>Copyright Erdinç Yılmaz</FooterText>

                                {loading ? <Loading>Loading...</Loading> : null}
                            </Page>
                        )}
                    />

                    <Route
                        path="/sessions/:session"
                        render={({ match }) => (
                            <Session
                                session={match.params.session}
                                origin={data.origin}
                                browser={(data.sessions || {})[match.params.session]}
                            />
                        )}
                    />
                </StyledViewport>
            </Router>
        </>
    );
};

const Page = styled.div`
    max-width: 1200px;
    margin: 0 auto;
    padding: 24px;
`;

const Header = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    h1 {
        margin: 0;
        font-size: 30px;
        color: #000000;
    }

    p {
        margin: 6px 0 0;
        color: #c40000;
        font-weight: 600;
    }
`;

const FooterText = styled.div`
    margin-top: 10px;
    color: #c40000;
    font-weight: 700;
    text-align: center;
`;

const Badge = styled.div`
    padding: 8px 14px;
    border-radius: 999px;
    font-weight: 700;
    font-size: 12px;

    &.ok {
        background: #e7f8ee;
        color: #1f7a3f;
    }

    &.err {
        background: #ffe8e8;
        color: #a12b2b;
    }
`;

const StatsGrid = styled.div`
    display: grid;
    grid-template-columns: repeat(4, minmax(120px, 1fr));
    gap: 12px;
    margin-bottom: 14px;

    @media (max-width: 860px) {
        grid-template-columns: repeat(2, minmax(120px, 1fr));
    }
`;

const StatCard = styled.div`
    background: #ffffff;
    border: 1px solid #dbe4ee;
    border-radius: 10px;
    padding: 14px;

    span {
        display: block;
        color: #677789;
        font-size: 12px;
    }

    strong {
        display: block;
        margin-top: 4px;
        font-size: 26px;
        color: #15212f;
    }
`;

const SectionGrid = styled.div`
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 12px;

    @media (max-width: 980px) {
        grid-template-columns: 1fr;
    }
`;

const Card = styled.div`
    background: #ffffff;
    border: 1px solid #dbe4ee;
    border-radius: 10px;
    padding: 16px;
    margin-bottom: 12px;

    h2 {
        margin: 0;
        color: #17212b;
        font-size: 20px;
    }

    p {
        margin: 6px 0 14px;
        color: #5d6c7c;
        font-size: 14px;
    }

    label {
        display: block;
        color: #425466;
        font-size: 13px;
        margin: 10px 0 6px;
    }

    input,
    select {
        width: 100%;
        border: 1px solid #ccd8e4;
        border-radius: 8px;
        height: 40px;
        padding: 0 10px;
        box-sizing: border-box;
        font-size: 14px;
        background: #fff;
    }
`;

const PrimaryButton = styled.button`
    width: 100%;
    margin-top: 14px;
    height: 42px;
    border: 0;
    border-radius: 8px;
    background: #1f7ae0;
    color: #fff;
    font-weight: 700;
    cursor: pointer;

    &:disabled {
        cursor: not-allowed;
        background: #9abce2;
    }
`;

const InlineError = styled.div`
    margin-top: 8px;
    color: #b11f1f;
    font-size: 12px;
`;

const ErrorBox = styled.div`
    margin-bottom: 12px;
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid #f4c6c6;
    background: #fff1f1;
    color: #a62b2b;
`;

const Readonly = styled.div`
    padding: 10px;
    border-radius: 8px;
    border: 1px solid #d5e0ea;
    background: #f5f8fb;
    color: #1b2733;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
    font-size: 13px;
`;

const Pre = styled.pre`
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
    padding: 12px;
    border-radius: 8px;
    border: 1px solid #d5e0ea;
    background: #f7fafc;
    color: #17212b;
    font-size: 12px;
    line-height: 1.4;
`;

const AccordionItem = styled.div`
    border: 1px solid #d5e0ea;
    border-radius: 8px;
    margin-bottom: 8px;
    overflow: hidden;
`;

const AccordionHeader = styled.button`
    width: 100%;
    border: 0;
    background: #f3f7fb;
    padding: 10px 12px;
    color: #223246;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
`;

const SessionTable = styled.table`
    width: 100%;
    border-collapse: collapse;

    th,
    td {
        border-bottom: 1px solid #e5edf5;
        text-align: left;
        padding: 8px 6px;
        font-size: 13px;
        color: #27364a;
    }

    th {
        color: #5b6c7f;
        font-weight: 600;
    }

    a {
        color: #1f7ae0;
        text-decoration: none;
    }
`;

const Loading = styled.div`
    color: #6b7d90;
    margin-top: 6px;
`;

export default Viewport;
