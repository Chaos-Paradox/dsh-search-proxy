/** Scoped styles: host theme tokens, compact sections and a distinct opt-in risk area. */
export const settingsStyles = `
.searxng-settings{
  --sx-border:var(--dsw-alias-border-l2,#e0e4eb);--sx-muted:var(--dsw-alias-label-secondary,#56637a);
  --sx-bg:var(--dsw-alias-bg-base,#fff);--sx-accent:var(--dsw-alias-link,#3868ce);
  --sx-soft:color-mix(in srgb,var(--sx-muted) 6%,var(--sx-bg));--sx-tint:color-mix(in srgb,var(--sx-accent) 7%,var(--sx-bg));
  --sx-good:#087650;--sx-warn:#925700;--sx-danger:#b42318;
  font-size:var(--dsh-content-font-size,14px);line-height:1.55;display:flex;flex-direction:column;gap:16px;
  width:100%;max-width:840px;min-width:0;margin:0 auto;container:sx / inline-size;overflow-wrap:anywhere
}
body[data-ds-dark-theme] .searxng-settings{--sx-good:#69dbad;--sx-warn:#edc472;--sx-danger:#ff9b94;color-scheme:dark}
.searxng-settings *{box-sizing:border-box}
.searxng-settings p{margin:0}
.searxng-settings h3{display:flex;align-items:center;gap:9px;font-size:16px;font-weight:650;line-height:1.5;margin:0}
.searxng-settings :is(input[type=checkbox],input[type=radio]){accent-color:var(--sx-accent);flex-shrink:0;width:15px;height:15px;margin:0}
.searxng-settings select,.searxng-settings .sx-input{font:inherit;color:inherit;background:var(--sx-bg);border:1px solid var(--sx-border);border-radius:8px;padding:9px 11px;min-height:40px;width:100%;min-width:0}
.searxng-settings select:focus-visible,.searxng-settings .sx-input:focus-visible{outline:2px solid var(--sx-accent);outline-offset:2px}
.searxng-settings .sx-card{border:1px solid var(--sx-border);background:var(--sx-bg);border-radius:16px;padding:20px 22px;box-shadow:0 2px 5px #11204005;min-width:0;display:flex;flex-direction:column;gap:14px}
.searxng-settings>div>.sx-card+.sx-card{margin-top:16px}
.searxng-settings .sx-card>button{align-self:flex-start}
.searxng-settings .sx-header,.searxng-settings .sx-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.searxng-settings .sx-actions{justify-content:flex-start}
.searxng-settings .sx-actions>button[aria-pressed=true]{border-color:var(--sx-accent);background:color-mix(in srgb,var(--sx-accent) 8%,var(--sx-bg))}
.searxng-settings .sx-muted{color:var(--sx-muted);font-size:13px}
.searxng-settings .sx-icon{color:var(--sx-accent);flex-shrink:0}
.searxng-settings .sx-service{border-color:color-mix(in srgb,var(--sx-accent) 20%,var(--sx-border));background:linear-gradient(120deg,var(--sx-tint),transparent 56%),var(--sx-bg)}
.searxng-settings .sx-identity{display:flex;align-items:center;gap:12px}
.searxng-settings .sx-identity h3{font-size:18px}
.searxng-settings .sx-identity .sx-icon{width:44px;height:44px;padding:10px;border-radius:13px;background:var(--dsw-static-deepseek-500,#3868ce);color:white}
.searxng-settings .sx-badge{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:600;padding:4px 10px;border-radius:20px;background:color-mix(in srgb,currentColor 9%,var(--sx-bg));color:var(--sx-muted)}
.searxng-settings .sx-badge:before{content:'';width:6px;height:6px;flex:none;border-radius:50%;background:currentColor}
.searxng-settings .sx-badge[data-phase=ready],.searxng-settings [data-risk=local] .sx-route-risk{color:var(--sx-good)}
.searxng-settings .sx-badge[data-phase=failed],.searxng-settings [data-risk=paid] .sx-route-risk,.searxng-settings [role=alert]{color:var(--sx-danger)}
.searxng-settings .sx-badge[data-phase=needs-setup],.searxng-settings [data-risk=unknown] .sx-route-risk{color:var(--sx-warn)}
.searxng-settings .sx-badge:is([data-phase=external],[data-phase=starting],[data-phase=preparing]){color:var(--sx-accent)}
.searxng-settings .sx-controls button{border-radius:10px}
.searxng-settings .sx-controls button:last-child:not(:first-child){margin-left:auto}
.searxng-settings .sx-count{font-size:12px;margin-right:7px;padding:2px 7px;border-radius:6px;color:var(--sx-accent);background:var(--sx-tint)}
.searxng-settings details{margin:0;min-width:0}
.searxng-settings summary{font-size:13px;font-weight:500;cursor:pointer;color:var(--sx-muted);padding:4px 0;list-style:none;display:flex;gap:9px;align-items:center}
.searxng-settings summary::-webkit-details-marker{display:none}
.searxng-settings summary:before{content:"";width:6px;height:6px;flex:none;margin:0 2px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg)}
.searxng-settings details[open]>summary:before{transform:rotate(45deg)}
.searxng-settings summary:hover,.searxng-settings details[open]>summary{color:var(--sx-accent)}
.searxng-settings details[open]>summary{margin-bottom:10px}
.searxng-settings details>p+*,.searxng-settings details>fieldset+*,.searxng-settings details>div+*,.searxng-settings details>button+*{margin-top:10px}
.searxng-settings .sx-diagnostics{border-top:1px solid var(--sx-border);padding-top:10px;display:flex;flex-wrap:wrap;gap:6px 26px}
.searxng-settings .sx-diagnostics>details[open]{width:100%}
.searxng-settings .sx-diagnostics ol{max-height:260px;overflow:auto}
.searxng-settings .sx-report{display:grid;grid-template-columns:minmax(0,min(34%,130px)) minmax(0,1fr);gap:8px 16px;font-size:13px}
.searxng-settings .sx-report dt{color:var(--sx-muted)}
.searxng-settings .sx-report dd{min-width:0;overflow-wrap:anywhere}
.searxng-settings a{color:var(--sx-accent);text-underline-offset:3px}
.searxng-settings .sx-service .sx-note{background:transparent;padding:0}
.searxng-settings .sx-service .sx-note>p:first-child{font-weight:550}
.searxng-settings .sx-note{background:var(--sx-soft);padding:12px 14px;border-radius:8px;display:grid;gap:6px}
.searxng-settings .sx-endpoint{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px 16px;background:var(--sx-soft);border-radius:8px;padding:12px 14px}
.searxng-settings .sx-endpoint code{font-size:13px;overflow-wrap:anywhere;user-select:all}
.searxng-settings .sx-endpoint a{font-size:13px}
.searxng-settings .sx-endpoint>p{grid-column:1/-1}
.searxng-settings .sx-routing[data-risk=paid]{border-color:color-mix(in srgb,var(--sx-danger) 40%,var(--sx-border))}
.searxng-settings .sx-route-list{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.searxng-settings .sx-route-list>div{background:var(--sx-soft);padding:12px 14px;border-radius:10px;display:grid;grid-template-columns:auto minmax(0,1fr);align-content:start;align-items:baseline;gap:6px 12px}
.searxng-settings .sx-route-list dt{font-size:13px;font-weight:550}
.searxng-settings .sx-route-list dd{display:contents}
.searxng-settings .sx-route-list code{font-size:14px;font-weight:600}
.searxng-settings .sx-route-list p{grid-column:1/-1}
.searxng-settings .sx-route-list [data-risk=paid] p{color:var(--sx-danger)}
.searxng-settings .sx-route-footer{border-top:1px solid var(--sx-border);padding-top:12px}
.searxng-settings .sx-route-footer .sx-muted{font-size:12px;font-variant-numeric:tabular-nums}
.searxng-settings .sx-route-footer .sx-actions{margin-left:auto}
.searxng-settings .sx-route-footer details[open]{width:100%}
.searxng-settings .sx-field{display:grid;gap:7px;min-width:0}
.searxng-settings .sx-field>label{font-weight:500;font-size:13px}
.searxng-settings .sx-check{display:flex;align-items:flex-start;gap:9px;font-size:13px}
.searxng-settings .sx-check>input{margin-top:3px}
.searxng-settings .sx-plain-fieldset{border:0;margin:0;padding:0;min-width:0;display:grid;gap:12px}
.searxng-settings .sx-plain-fieldset>legend{margin-bottom:10px;font-size:13px;font-weight:600}
.searxng-settings .sx-mode-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.searxng-settings .sx-mode-grid label{display:flex;align-items:center;gap:8px;border:1px solid var(--sx-border);border-radius:8px;padding:9px 11px;font-size:13px;cursor:pointer;min-height:44px}
.searxng-settings .sx-mode-grid label:has(input:checked){border-color:var(--sx-accent);background:color-mix(in srgb,var(--sx-accent) 8%,var(--sx-bg))}
.searxng-settings .sx-mode-grid label:has(input:disabled){cursor:default;opacity:.65}
.searxng-settings .sx-port{display:grid;gap:8px;border-top:1px solid var(--sx-border);padding-top:12px}
.searxng-settings .sx-port input{max-width:13ch}
.searxng-settings .sx-choice{border:0;padding:0;margin:0;min-width:0}
.searxng-settings .sx-choice>legend{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;font-weight:600}
.searxng-settings .sx-choice>p,.searxng-settings .sx-choice>details{margin-top:8px}
.searxng-settings .sx-engine-group{margin-top:14px}
.searxng-settings .sx-engine-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 8px;list-style:none;padding:0;margin:6px 0 0}
.searxng-settings .sx-engine-grid label{display:flex;align-items:center;gap:8px;background:var(--sx-soft);border:1px solid transparent;border-radius:8px;padding:8px 10px;font-size:13px;cursor:pointer;min-height:36px}
.searxng-settings .sx-engine-grid label:has(input:checked){border-color:color-mix(in srgb,var(--sx-accent) 55%,var(--sx-border));background:color-mix(in srgb,var(--sx-accent) 6%,var(--sx-bg))}
.searxng-settings .sx-engine-grid label:has(input:enabled):hover,.searxng-settings .sx-mode-grid label:has(input:enabled):hover{border-color:var(--sx-accent)}
.searxng-settings .sx-engine-grid label:has(input:disabled){cursor:default;opacity:.65}
.searxng-settings .sx-version{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--sx-muted);padding:0 2px}
.searxng-settings .sx-risk{border:1px solid color-mix(in srgb,var(--sx-danger) 45%,var(--sx-border));border-left:3px solid var(--sx-danger);background:color-mix(in srgb,var(--sx-danger) 4%,var(--sx-bg));margin-top:6px}
.searxng-settings .sx-risk h3,.searxng-settings .sx-risk-label,.searxng-settings .sx-risk a{color:var(--sx-danger)}
.searxng-settings .sx-risk-label{font-size:11px;font-weight:650;border:1px solid color-mix(in srgb,var(--sx-danger) 30%,transparent);border-radius:5px;padding:2px 7px;white-space:nowrap}
.searxng-settings .sx-risk .sx-actions>button{color:var(--sx-danger);border-color:color-mix(in srgb,var(--sx-danger) 35%,var(--sx-border))}
.searxng-settings .sx-risk .sx-note{background:color-mix(in srgb,var(--sx-danger) 5%,var(--sx-bg))}
.searxng-settings .sx-risk .sx-check{border:1px solid color-mix(in srgb,var(--sx-danger) 25%,var(--sx-border));border-radius:8px;padding:12px}
.searxng-settings .sx-risk input[type=checkbox]{accent-color:var(--sx-danger)}
.searxng-settings .sx-proxy-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(110px,1fr);gap:14px}
.searxng-settings .sx-proxy-grid .sx-wide{grid-column:1/-1}
.searxng-settings .sx-statement{display:grid;gap:12px;font-size:13px}
.searxng-settings .sx-input[aria-invalid=true]{border-color:var(--sx-danger)}
.searxng-proxy-dialog{width:min(680px,100%);max-height:100%;font-size:14px}
.searxng-proxy-dialog-content{overflow-y:auto;min-height:0}
.searxng-proxy-dialog h2{color:var(--sx-danger)}
.searxng-proxy-dialog .searxng-settings{width:100%}
.searxng-settings .sx-log-hints{font-size:12px;color:var(--sx-muted);padding-left:18px;margin:10px 0}
.searxng-settings .sx-log-hints li+li{margin-top:6px}
@container sx (max-width:560px){
  .searxng-settings .sx-card{padding:16px;gap:12px}
  .searxng-settings :is(.sx-proxy-grid,.sx-mode-grid,.sx-endpoint,.sx-route-list){grid-template-columns:1fr}
  .searxng-settings .sx-engine-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .searxng-settings .sx-controls button:last-child:not(:first-child){margin-left:0}
  .searxng-settings .sx-diagnostics{column-gap:16px}
}
@container sx (max-width:350px){
  .searxng-settings .sx-engine-grid{grid-template-columns:1fr}
  .searxng-settings .sx-actions button{height:auto;min-height:30px;white-space:normal}
}
`
