// The rest of the estate of Example Corp: a mid-size company's servers, their
// scan results and people, so that lists, charts and filters look the way they
// do in daily use. fixtures.ts holds the few records the pages name; this file
// adds volume. Same rules: fictional names, documentation addresses, public
// CVE identifiers.

import type { NessusHost, NessusItem, NucleiHit, SastHit } from './fixtures.ts'

const LINUX = 'Linux Kernel 5.15 on Ubuntu 22.04'
const DEBIAN = 'Linux Kernel 6.1 on Debian 12'
const RHEL = 'Linux Kernel 5.14 on Red Hat Enterprise Linux 9'
const WIN19 = 'Microsoft Windows Server 2019 Standard'
const WIN22 = 'Microsoft Windows Server 2022 Standard'

type Item = NessusItem
const item = (sev: 0 | 1 | 2 | 3 | 4, port: number, svc: string, id: number, name: string, family: string, cvss: number, cve: string | undefined, synopsis: string, solution: string, output?: string): Item => ({
  port, svc, sev, id, name, family, cvss, cve: cve ? [cve] : undefined, synopsis, solution, output,
})

// What a weekly network scan finds, by the software that has it.
const V: Record<string, Item> = {
  regresshion: item(3, 22, 'ssh', 201194, 'OpenSSH < 9.8p1 regreSSHion Remote Code Execution', 'Misc.', 8.1, 'CVE-2024-6387', 'The SSH server has a race condition in its signal handler that can lead to remote code execution as root.', 'Upgrade to OpenSSH 9.8p1 or the fixed package of the distribution.', 'Installed version : 8.9p1\nFixed version : 9.8p1'),
  sshmac: item(1, 22, 'ssh', 71049, 'SSH Weak MAC Algorithms Enabled', 'Misc.', 3.7, undefined, 'The remote SSH server allows MD5 and 96-bit MAC algorithms.', 'Disable the MD5 and 96-bit MAC algorithms in sshd_config.'),
  rapidreset: item(3, 443, 'www', 182871, 'HTTP/2 Rapid Reset Denial of Service', 'Web Servers', 7.5, 'CVE-2023-44487', 'The HTTP/2 server can be overloaded by a client that opens and cancels streams quickly.', 'Upgrade the web server and limit concurrent streams.'),
  httpd: item(4, 443, 'www', 172186, 'Apache 2.4.x < 2.4.56 HTTP Request Smuggling', 'Web Servers', 9.8, 'CVE-2023-25690', 'Some mod_proxy configurations allow HTTP request smuggling.', 'Upgrade to Apache 2.4.56 or later.', 'Installed version : 2.4.52\nFixed version : 2.4.56'),
  httpdrewrite: item(4, 443, 'www', 201198, 'Apache 2.4.x < 2.4.60 mod_rewrite Path Handling', 'Web Servers', 9.1, 'CVE-2024-38475', 'Improper escaping of output in mod_rewrite lets an attacker reach files the server should not serve.', 'Upgrade to Apache 2.4.60 or later.', 'Installed version : 2.4.57\nFixed version : 2.4.60'),
  opensslx509: item(3, 443, 'www', 158974, 'OpenSSL 1.1.1 < 1.1.1n Infinite Loop in Certificate Parsing', 'Web Servers', 7.5, 'CVE-2022-0778', 'Parsing a crafted certificate can make the process loop forever.', 'Upgrade to OpenSSL 1.1.1n or later.'),
  curlsocks: item(3, 0, 'general', 182873, 'curl 7.69 < 8.4.0 SOCKS5 Heap Buffer Overflow', 'Misc.', 8.8, 'CVE-2023-38545', 'The installed curl can overflow a heap buffer during a SOCKS5 handshake.', 'Upgrade curl to 8.4.0 or later.', 'Path : /usr/bin/curl\nInstalled version : 7.81.0\nFixed version : 8.4.0'),
  zlib: item(3, 0, 'general', 164040, 'zlib < 1.2.13 Heap Buffer Overflow in inflate', 'Misc.', 8.1, 'CVE-2022-37434', 'The installed zlib can overflow a buffer through a large gzip header.', 'Upgrade zlib to 1.2.13 or later.'),
  pwnkit: item(3, 0, 'general', 157112, 'Polkit pkexec Local Privilege Escalation (PwnKit)', 'Local Security Checks', 7.8, 'CVE-2021-4034', 'A local user can become root through pkexec.', 'Install the fixed polkit package.'),
  nftables: item(3, 0, 'general', 193911, 'Linux Kernel nf_tables Use-After-Free', 'Local Security Checks', 7.8, 'CVE-2024-1086', 'A local user can become root through the netfilter subsystem of the kernel.', 'Install the kernel update and restart the host.', 'Running kernel : 5.15.0-91-generic\nFixed kernel : 5.15.0-101-generic'),
  overlayfs: item(2, 0, 'general', 174521, 'Linux Kernel OverlayFS Privilege Escalation', 'Local Security Checks', 6.7, 'CVE-2023-0386', 'A local user can gain privileges through a copied setuid file.', 'Install the kernel update and restart the host.'),
  tls10: item(2, 443, 'www', 157288, 'TLS Version 1.1 Deprecated Protocol', 'Service detection', 6.5, undefined, 'The remote service accepts connections with TLS 1.1.', 'Enable TLS 1.2 and 1.3 and disable TLS 1.0 and 1.1.'),
  cert: item(2, 443, 'www', 51192, 'SSL Certificate Cannot Be Trusted', 'General', 6.5, undefined, 'The certificate chain of this service does not end at a trusted authority.', 'Install a certificate from a trusted authority.'),
  hsts: item(2, 443, 'www', 142960, 'HSTS Missing From HTTPS Server', 'Web Servers', 5.3, undefined, 'The HTTPS server does not send the Strict-Transport-Security header.', 'Send the Strict-Transport-Security header.'),
  sweet32: item(2, 443, 'www', 42873, 'SSL Medium Strength Cipher Suites Supported (SWEET32)', 'General', 5.3, 'CVE-2016-2183', 'The remote service offers cipher suites with a 64-bit block.', 'Remove 3DES cipher suites from the configuration.'),
  icmp: item(1, 0, 'general', 10114, 'ICMP Timestamp Request Remote Date Disclosure', 'General', 2.1, 'CVE-1999-0524', 'The host answers ICMP timestamp requests.', 'Filter ICMP timestamp requests.'),
  tomcat: item(3, 8080, 'www', 197826, 'Apache Tomcat 9.0.x < 9.0.86 Denial of Service', 'Web Servers', 7.5, 'CVE-2024-24549', 'An HTTP/2 request that exceeds the header limit is not reset at once.', 'Upgrade to Apache Tomcat 9.0.86 or later.', 'Installed version : 9.0.71\nFixed version : 9.0.86'),
  spring: item(4, 8080, 'www', 159374, 'Spring Framework < 5.2.20 / 5.3.18 Remote Code Execution (Spring4Shell)', 'CGI abuses', 9.8, 'CVE-2022-22965', 'The application runs a Spring Framework version that allows remote code execution through data binding.', 'Upgrade Spring Framework to 5.3.18 or later.'),
  tomcatexamples: item(2, 8080, 'www', 12085, 'Apache Tomcat Default Files', 'Web Servers', 5.3, undefined, 'The default error page and example files are installed.', 'Remove the example files and set a custom error page.'),
  pg: item(3, 5432, 'postgresql', 190478, 'PostgreSQL 15.x < 15.6 SQL Injection Through Refresh', 'Databases', 8.0, 'CVE-2024-0985', 'A late privilege drop lets an object creator run SQL as the user who refreshes a view.', 'Upgrade to PostgreSQL 15.6 or later.', 'Installed version : 15.4\nFixed version : 15.6'),
  pgtls: item(2, 5432, 'postgresql', 118224, 'PostgreSQL Server Accepts Connections Without TLS', 'Databases', 5.9, undefined, 'The remote database server accepts unencrypted connections.', 'Require TLS for every connection in pg_hba.conf.'),
  mysql: item(2, 3306, 'mysql', 174510, 'MySQL 8.0.x < 8.0.33 Multiple Vulnerabilities', 'Databases', 6.5, 'CVE-2023-21912', 'The remote MySQL version has several known vulnerabilities.', 'Upgrade to MySQL 8.0.33 or later.', 'Installed version : 8.0.31\nFixed version : 8.0.33'),
  redis: item(3, 6379, 'redis', 178485, 'Redis 7.0.x < 7.0.12 Heap Overflow in Lua Scripts', 'Databases', 8.8, 'CVE-2022-24834', 'A crafted Lua script can overflow the heap of the Redis server.', 'Upgrade to Redis 7.0.12 or later.'),
  redisauth: item(3, 6379, 'redis', 100634, 'Redis Server Unprotected by Password Authentication', 'Databases', 7.5, undefined, 'The Redis server answers commands without a password.', 'Set requirepass or an ACL and bind to the internal interface.'),
  smbsign: item(2, 445, 'cifs', 57608, 'SMB Signing Not Required', 'Misc.', 5.3, undefined, 'Signing is not required on the remote SMB server.', 'Require message signing in the host configuration.'),
  clfs: item(3, 0, 'general', 174108, 'Windows Security Updates April 2023: Common Log File System', 'Windows: Microsoft Bulletins', 7.8, 'CVE-2023-28252', 'A local user can gain SYSTEM rights through the Common Log File System driver.', 'Install the cumulative update of April 2023 or later.'),
  tcpip6: item(4, 0, 'general', 205460, 'Windows Security Updates August 2024: TCP/IP IPv6 Remote Code Execution', 'Windows: Microsoft Bulletins', 9.8, 'CVE-2024-38063', 'A remote attacker can run code by sending IPv6 packets.', 'Install the cumulative update of August 2024 or later.'),
  winkernel: item(3, 0, 'general', 200348, 'Windows Security Updates June 2024: Kernel Privilege Escalation', 'Windows: Microsoft Bulletins', 7.0, 'CVE-2024-30088', 'A local user can gain SYSTEM rights through a race condition in the kernel.', 'Install the cumulative update of June 2024 or later.'),
  zerologon: item(4, 445, 'cifs', 140657, 'Microsoft Netlogon Elevation of Privilege (Zerologon)', 'Windows', 10, 'CVE-2020-1472', 'The Netlogon service lets an attacker reset the computer account of a domain controller.', 'Install the August 2020 update or later and enforce secure channel.'),
  ldapsign: item(2, 389, 'ldap', 158910, 'LDAP Signing Not Required on Domain Controller', 'Windows', 5.9, undefined, 'The domain controller accepts unsigned LDAP binds.', 'Require LDAP signing through group policy.'),
  rdpcert: item(2, 3389, 'msrdp', 18405, 'Remote Desktop Protocol Server Man-in-the-Middle Weakness', 'Windows', 5.1, 'CVE-2005-1794', 'The Remote Desktop server uses a fixed key, which allows a man in the middle.', 'Require TLS and network level authentication.'),
  esxi: item(4, 443, 'www', 146826, 'VMware vCenter Server vSphere Client Remote Code Execution', 'Misc.', 9.8, 'CVE-2021-21972', 'A plugin of the vSphere Client lets an attacker upload files without signing in.', 'Upgrade to vCenter Server 7.0 U1c or 6.7 U3l.'),
  snmp: item(3, 161, 'snmp', 41028, 'SNMP Agent Default Community Name (public)', 'SNMP', 7.5, 'CVE-1999-0517', 'The community name of the SNMP agent can be guessed.', 'Change the community name or move to SNMPv3.'),
  telnet: item(2, 23, 'telnet', 42263, 'Unencrypted Telnet Server', 'Misc.', 6.5, undefined, 'The remote Telnet server sends traffic in clear text.', 'Disable Telnet and use SSH.'),
  exchange: item(4, 443, 'www', 147171, 'Microsoft Exchange Server Remote Code Execution (ProxyLogon)', 'Windows', 9.8, 'CVE-2021-26855', 'The Exchange server is missing the March 2021 security update.', 'Install the March 2021 security update or a later cumulative update.'),
  citrix: item(4, 443, 'www', 178442, 'Citrix ADC and Gateway Unauthenticated Remote Code Execution', 'CGI abuses', 9.8, 'CVE-2023-3519', 'The gateway allows remote code execution without signing in.', 'Upgrade to 13.1-49.13 or later.'),
  confluence: item(4, 8090, 'www', 182682, 'Atlassian Confluence Broken Access Control', 'CGI abuses', 9.8, 'CVE-2023-22515', 'An outside user can create an administrator account.', 'Upgrade to 8.3.3, 8.4.3, 8.5.2 or later.'),
  bind: item(3, 53, 'dns', 190462, 'ISC BIND 9.16.x < 9.16.48 KeyTrap Denial of Service', 'DNS', 7.5, 'CVE-2023-50387', 'Validating a crafted DNSSEC answer uses all of the processor.', 'Upgrade to BIND 9.16.48 or later.'),
  recursion: item(2, 53, 'dns', 10539, 'DNS Server Recursive Query Cache Poisoning Weakness', 'DNS', 5.0, undefined, 'The name server answers recursive queries for anyone.', 'Limit recursion to the internal networks.'),
}

type Role = [prefix: string, count: number, net: '203.0.113' | '198.51.100' | '192.0.2', from: number, os: string, items: string[], domain?: string]
const roles: Role[] = [
  ['web', 8, '203.0.113', 40, LINUX, ['rapidreset', 'httpd', 'httpdrewrite', 'regresshion', 'tls10', 'hsts', 'sweet32', 'sshmac', 'icmp', 'opensslx509']],
  ['app', 8, '192.0.2', 60, RHEL, ['tomcat', 'spring', 'tomcatexamples', 'regresshion', 'nftables', 'curlsocks', 'cert', 'zlib', 'sshmac']],
  ['db', 6, '192.0.2', 90, LINUX, ['pg', 'pgtls', 'nftables', 'overlayfs', 'sshmac', 'pwnkit']],
  ['cache', 4, '192.0.2', 100, DEBIAN, ['redis', 'redisauth', 'nftables', 'sshmac']],
  ['orders-db', 2, '192.0.2', 110, RHEL, ['mysql', 'curlsocks', 'zlib', 'sshmac']],
  ['k8s-node', 6, '192.0.2', 120, DEBIAN, ['nftables', 'overlayfs', 'curlsocks', 'regresshion', 'icmp']],
  ['dc', 2, '192.0.2', 10, WIN19, ['zerologon', 'ldapsign', 'smbsign', 'winkernel', 'rdpcert']],
  ['files', 3, '192.0.2', 15, WIN22, ['smbsign', 'tcpip6', 'clfs', 'rdpcert', 'winkernel']],
  ['ws-admin', 5, '192.0.2', 150, WIN22, ['clfs', 'winkernel', 'tcpip6', 'smbsign', 'rdpcert']],
  ['vcenter', 1, '192.0.2', 30, 'VMware vCenter Server 7.0', ['esxi', 'cert', 'sweet32']],
  ['sw-core', 3, '192.0.2', 2, 'Cisco IOS XE 17.3', ['snmp', 'telnet', 'sshmac']],
  ['ns', 2, '198.51.100', 53, DEBIAN, ['bind', 'recursion', 'regresshion', 'sshmac'], 'example.net'],
  ['gw', 2, '198.51.100', 20, 'Citrix ADC 13.1', ['citrix', 'tls10', 'cert'], 'example.net'],
  ['pay', 2, '198.51.100', 60, RHEL, ['tomcat', 'opensslx509', 'hsts', 'regresshion', 'rapidreset'], 'example.org'],
  ['wiki', 1, '203.0.113', 70, LINUX, ['confluence', 'hsts', 'sweet32']],
  ['exchange', 1, '203.0.113', 21, WIN19, ['exchange', 'tls10', 'smbsign', 'clfs']],
]

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)

export const estateHosts: NessusHost[] = roles.flatMap(([prefix, count, net, from, os, keys, domain = 'example.com']) =>
  Array.from({ length: count }, (_, i) => {
    const fqdn = `${prefix}${count > 1 ? `-${String(i + 1).padStart(2, '0')}` : ''}.${domain}`
    // Hosts of one kind share most of their findings, not all: they are patched one by one.
    const items = keys.filter((k, n) => count === 1 || (hash(k + prefix) + i * 5 + n) % 7 < (n < 2 ? 5 : 4)).map((k) => V[k])
    items.push({ port: 22, svc: 'ssh', sev: 0, id: 22964, name: 'Service Detection', family: 'Service detection', synopsis: 'The remote service could be identified.', output: 'An SSH server is running on this port.' })
    return { ip: `${net}.${from + i}`, fqdn, os, items: items.length > 1 ? items : [V[keys[0]], ...items] }
  })
)

// ---------------------------------------------------------------------------
// Web scan of the public sites
// ---------------------------------------------------------------------------
type Tpl = Omit<NucleiHit, 'host' | 'ip'>
const T: Record<string, Tpl> = {
  panel: { id: 'admin-panel', name: 'Administration Panel - Exposed', severity: 'medium', tags: ['panel', 'exposure'], path: '/admin/login', description: 'The sign-in page of the administration panel can be reached from the internet.', remediation: 'Limit the panel to the office network or the VPN.', cwe: 'CWE-1125', status: 200, respHeaders: 'Content-Type: text/html', respBody: '<html><head><title>Admin sign in</title></head><body><form action="/admin/login" method="post">...</form></body></html>' },
  env: { id: 'env-file', name: 'Environment File - Exposed', severity: 'high', tags: ['config', 'exposure'], path: '/.env', description: 'The environment file of the application is readable and holds connection settings.', remediation: 'Remove the file from the web root and change every value it held.', cwe: 'CWE-538', cvss: 7.5, status: 200, respHeaders: 'Content-Type: text/plain', respBody: 'APP_ENV=production\nAPP_URL=https://shop.example.org\nDB_HOST=orders-db-01.example.com\nDB_USERNAME=shop\nDB_PASSWORD=********' },
  cors: { id: 'cors-misconfig', name: 'CORS Policy Accepts Any Origin With Credentials', severity: 'high', tags: ['cors', 'misconfig'], path: '/v2/profile', description: 'The API repeats the Origin header and allows credentials, so any site can read answers as the signed-in user.', remediation: 'Allow only the known origins.', cwe: 'CWE-942', cvss: 7.4, status: 200, respHeaders: 'Access-Control-Allow-Origin: https://other.example.net\r\nAccess-Control-Allow-Credentials: true', respBody: '{"id":100245,"name":"Customer A"}' },
  xss: { id: 'reflected-xss', name: 'Reflected Cross-Site Scripting', severity: 'high', tags: ['xss', 'dast'], path: '/search?q=%22%3E%3Csvg%20onload%3Dalert(1)%3E', description: 'The search page writes the q parameter into the page without encoding it.', remediation: 'Encode the value for the place in the page where it is written.', cwe: 'CWE-79', cvss: 7.1, status: 200, respHeaders: 'Content-Type: text/html; charset=utf-8', respBody: '<h1>Results for ""><svg onload=alert(1)>"</h1>' },
  sqli: { id: 'sqli-error-based', name: 'SQL Injection - Error Based', severity: 'critical', tags: ['sqli', 'dast'], path: "/api/products?category=12'", description: 'A quote in the category parameter reaches the database and returns a syntax error.', remediation: 'Use parameterised queries for every value from the request.', cwe: 'CWE-89', cvss: 9.8, status: 500, respHeaders: 'Content-Type: application/json', respBody: '{"error":"syntax error at or near \\"\'\\" at character 58"}' },
  cookie: { id: 'cookies-without-secure', name: 'Cookies Without Secure Attribute', severity: 'info', tags: ['misconfig', 'cookies'], path: '/', description: 'A cookie is set without the Secure attribute.', remediation: 'Set Secure, HttpOnly and SameSite on every cookie.', status: 200, respHeaders: 'Set-Cookie: lang=en; Path=/', respBody: '' },
  headers: { id: 'missing-csp', name: 'Content Security Policy Missing', severity: 'low', tags: ['misconfig', 'headers'], path: '/', description: 'The response has no Content-Security-Policy header.', remediation: 'Send a Content-Security-Policy that names the allowed sources.', status: 200, respHeaders: 'Content-Type: text/html; charset=utf-8', respBody: '<!doctype html>' },
  version: { id: 'server-version', name: 'Server Version Disclosure', severity: 'low', tags: ['tech', 'misconfig'], path: '/', description: 'The Server header names the exact version of the web server.', remediation: 'Turn off version details in the server configuration.', status: 200, respHeaders: 'Server: nginx/1.18.0 (Ubuntu)', respBody: '' },
  actuator: { id: 'springboot-actuator', name: 'Spring Boot Actuator - Exposed', severity: 'medium', tags: ['springboot', 'exposure'], path: '/actuator', description: 'The management endpoints of the application answer without signing in.', remediation: 'Require a role for the actuator endpoints or move them to an internal port.', cwe: 'CWE-200', cvss: 5.3, status: 200, respHeaders: 'Content-Type: application/vnd.spring-boot.actuator.v3+json', respBody: '{"_links":{"health":{"href":"/actuator/health"},"env":{"href":"/actuator/env"},"heapdump":{"href":"/actuator/heapdump"}}}' },
  backup: { id: 'backup-files', name: 'Backup File - Exposed', severity: 'medium', tags: ['exposure', 'backup'], path: '/shop.zip', description: 'An archive of the site can be downloaded.', remediation: 'Remove the archive from the web root.', cwe: 'CWE-530', status: 200, respHeaders: 'Content-Type: application/zip', respBody: 'PK...' },
}
const web = (key: string, host: string, ip: string): NucleiHit => ({ ...T[key], host: `https://${host}`, ip })
export const estateWeb: NucleiHit[] = [
  web('xss', 'shop.example.org', '198.51.100.30'), web('sqli', 'shop.example.org', '198.51.100.30'), web('env', 'shop.example.org', '198.51.100.30'), web('backup', 'shop.example.org', '198.51.100.30'), web('cookie', 'shop.example.org', '198.51.100.30'), web('headers', 'shop.example.org', '198.51.100.30'),
  web('cors', 'api.example.com', '203.0.113.11'), web('actuator', 'api.example.com', '203.0.113.11'), web('version', 'api.example.com', '203.0.113.11'),
  web('panel', 'app.example.com', '203.0.113.10'), web('headers', 'app.example.com', '203.0.113.10'), web('cookie', 'app.example.com', '203.0.113.10'),
  web('panel', 'partner.example.com', '203.0.113.44'), web('xss', 'partner.example.com', '203.0.113.44'), web('headers', 'partner.example.com', '203.0.113.44'),
  web('actuator', 'staging.example.com', '203.0.113.30'), web('panel', 'staging.example.com', '203.0.113.30'),
  web('version', 'careers.example.com', '203.0.113.45'), web('headers', 'careers.example.com', '203.0.113.45'), web('backup', 'careers.example.com', '203.0.113.45'),
  web('cors', 'pay-01.example.org', '198.51.100.60'), web('version', 'pay-01.example.org', '198.51.100.60'), web('headers', 'pay-02.example.org', '198.51.100.61'),
  web('headers', 'wiki.example.com', '203.0.113.70'), web('version', 'support.example.com', '203.0.113.46'), web('panel', 'support.example.com', '203.0.113.46'),
]

// Names and sites no scan file creates.
export const estateNames: { name: string; type: string; criticality: string; exposure: string; tags?: string[] }[] = [
  { name: 'partner.example.com', type: 'subdomain', criticality: 'high', exposure: 'public', tags: ['partners'] },
  { name: 'careers.example.com', type: 'subdomain', criticality: 'low', exposure: 'public' },
  { name: 'support.example.com', type: 'subdomain', criticality: 'medium', exposure: 'public' },
  { name: 'cdn.example.com', type: 'subdomain', criticality: 'medium', exposure: 'public' },
  { name: 'docs.example.com', type: 'subdomain', criticality: 'low', exposure: 'public' },
  { name: 'pay.example.org', type: 'subdomain', criticality: 'critical', exposure: 'public', tags: ['pci'] },
  { name: 'blog.example.org', type: 'subdomain', criticality: 'low', exposure: 'public' },
  { name: 'https://partner.example.com', type: 'website', criticality: 'high', exposure: 'public' },
  { name: 'https://support.example.com', type: 'website', criticality: 'medium', exposure: 'public' },
  { name: 'https://careers.example.com', type: 'website', criticality: 'low', exposure: 'public' },
  { name: 'partner-portal', type: 'application', criticality: 'high', exposure: 'public' },
  { name: 'order-service', type: 'application', criticality: 'critical', exposure: 'private' },
  { name: 'orders-db', type: 'database', criticality: 'critical', exposure: 'private' },
  { name: 'reporting-warehouse', type: 'database', criticality: 'high', exposure: 'private' },
  { name: 'arn:aws:s3:::example-corp-backups', type: 'storage', criticality: 'high', exposure: 'private' },
  { name: 'arn:aws:s3:::example-corp-web-assets', type: 'storage', criticality: 'medium', exposure: 'public' },
  { name: 'arn:aws:iam::123456789012:role/backup-operator', type: 'iam_role', criticality: 'medium', exposure: 'private' },
  { name: 'i-0fed987cba6543210', type: 'compute', criticality: 'medium', exposure: 'private' },
  { name: 'registry.example.com/payments-api:3.8.2', type: 'container', criticality: 'high', exposure: 'private' },
  { name: 'registry.example.com/mobile-api:1.22.0', type: 'container', criticality: 'high', exposure: 'private' },
]

// ---------------------------------------------------------------------------
// Code findings of the other repositories
// ---------------------------------------------------------------------------
const hit = (rule: string, name: string, sev: 'critical' | 'high' | 'medium' | 'low', cwe: string, path: string, line: number, snippet: string, message: string): SastHit => ({
  rule, name, level: sev === 'low' ? 'note' : sev === 'medium' ? 'warning' : 'error', sev, cwe, path, line, snippet, message,
})
export const estateCode: Record<string, SastHit[]> = {
  'github.com/example-corp/mobile-api': [
    hit('javascript.lang.security.audit.path-traversal', 'Path traversal in a file download', 'high', 'CWE-22', 'src/routes/files.ts', 41, 'res.sendFile(path.join(uploads, req.params.name))', 'The file name comes from the request. Resolve it and check that it stays in the uploads directory.'),
    hit('javascript.express.security.audit.xss.direct-response-write', 'User input written into the response', 'medium', 'CWE-79', 'src/routes/debug.ts', 18, 'res.send(`<pre>${req.query.message}</pre>`)', 'Encode the value before it is written into HTML.'),
    hit('javascript.lang.security.audit.hardcoded-hmac-key', 'HMAC key in the source code', 'high', 'CWE-798', 'src/lib/webhook.ts', 7, "createHmac('sha256', 'change-me')", 'Read the key from the secret store.'),
  ],
  'github.com/example-corp/admin-portal': [
    hit('typescript.react.security.audit.react-href-var', 'Link address from user input', 'medium', 'CWE-79', 'src/pages/Links.tsx', 63, '<a href={item.url}>', 'Check the scheme of the address before it is used in a link.'),
    hit('javascript.browser.security.insecure-document-method', 'innerHTML set from an API answer', 'medium', 'CWE-79', 'src/components/Preview.tsx', 29, 'ref.current.innerHTML = body', 'Use textContent, or sanitise the HTML first.'),
    hit('javascript.express.security.audit.express-open-redirect', 'Open redirect after sign-in', 'medium', 'CWE-601', 'src/server/login.ts', 88, 'res.redirect(req.query.next)', 'Accept only relative paths.'),
  ],
  'github.com/example-corp/identity-service': [
    hit('go.lang.security.audit.crypto.use-of-md5', 'MD5 used for a token digest', 'medium', 'CWE-328', 'internal/token/digest.go', 22, 'sum := md5.Sum([]byte(token))', 'Use SHA-256 for digests.'),
    hit('go.lang.security.audit.net.use-tls', 'HTTP server without TLS', 'low', 'CWE-319', 'cmd/server/main.go', 71, 'http.ListenAndServe(addr, mux)', 'Serve TLS, or end TLS in front of the service.'),
    hit('go.jwt-go.security.jwt-none-alg', 'Token signature not checked', 'critical', 'CWE-347', 'internal/token/parse.go', 38, 'parser.ParseUnverified(raw, &claims)', 'Verify the signature before the claims are used.'),
  ],
  'gitlab.com/example-corp/notification-worker': [
    hit('python.lang.security.audit.subprocess-shell-true', 'Shell command built from a message field', 'high', 'CWE-78', 'worker/render.py', 54, 'subprocess.run(f"convert {name} out.png", shell=True)', 'Pass the arguments as a list and leave shell off.'),
    hit('python.lang.security.deserialization.pickle', 'pickle loads data from the queue', 'high', 'CWE-502', 'worker/queue.py', 33, 'pickle.loads(message.body)', 'Use JSON for messages.'),
  ],
  'gitlab.com/example-corp/billing-jobs': [
    hit('python.requests.security.disabled-cert-validation', 'Certificate check turned off', 'high', 'CWE-295', 'jobs/export.py', 27, 'requests.post(url, json=rows, verify=False)', 'Leave the certificate check on and add the internal authority.'),
    hit('python.sqlalchemy.security.audit.avoid-sqlalchemy-text', 'SQL text built with a format string', 'medium', 'CWE-89', 'jobs/report.py', 61, 'session.execute(text(f"SELECT * FROM invoices WHERE month = \'{month}\'"))', 'Use bound parameters.'),
  ],
  'github.com/example-corp/search-indexer': [
    hit('java.lang.security.audit.xxe.documentbuilderfactory', 'XML parser resolves external entities', 'high', 'CWE-611', 'src/main/java/com/example/index/FeedReader.java', 45, 'DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(in)', 'Disable external entities before parsing.'),
    hit('java.lang.security.audit.crypto.weak-random', 'Predictable random number for a lock id', 'low', 'CWE-330', 'src/main/java/com/example/index/Lock.java', 19, 'new Random().nextLong()', 'Use SecureRandom when the value must not be guessed.'),
  ],
}

// ---------------------------------------------------------------------------
// People and teams
// ---------------------------------------------------------------------------
export const colleagues: { email: string; name: string; role: 'admin' | 'member' | 'viewer' }[] = [
  { email: 'morgan@example.com', name: 'Morgan Example', role: 'member' },
  { email: 'dana@example.com', name: 'Dana Sample', role: 'member' },
  { email: 'jamie@example.com', name: 'Jamie Demo', role: 'member' },
  { email: 'robin@example.com', name: 'Robin Sample', role: 'member' },
  { email: 'avery@example.com', name: 'Avery Example', role: 'member' },
  { email: 'linh@example.com', name: 'Linh Example', role: 'member' },
  { email: 'noor@example.com', name: 'Noor Sample', role: 'member' },
  { email: 'kim@example.com', name: 'Kim Example', role: 'viewer' },
]
export const teams: { name: string; slug: string; description: string; members: string[] }[] = [
  { name: 'Application team', slug: 'application-team', description: 'Customer portal, public API and online shop', members: ['sam', 'dana', 'linh'] },
  { name: 'Infrastructure team', slug: 'infrastructure-team', description: 'Perimeter, servers and the cloud account', members: ['casey', 'jordan', 'morgan'] },
  { name: 'Payments team', slug: 'payments-team', description: 'Card payments and the order service', members: ['jamie', 'noor'] },
  { name: 'Platform team', slug: 'platform-team', description: 'Build servers, container platform and registries', members: ['robin', 'morgan'] },
  { name: 'Workplace IT', slug: 'workplace-it', description: 'Mail, VPN, domain controllers and workstations', members: ['avery', 'casey'] },
]

// ---------------------------------------------------------------------------
// Remediation tasks and decisions
// ---------------------------------------------------------------------------
export const tasks: { title: string; description: string; findings: string[]; assignee: string; days: number }[] = [
  { title: 'Update OpenSSH to 9.8p1', description: 'Install the fixed package on every Linux server and restart the SSH service.', findings: ['OpenSSH < 9.8p1'], assignee: 'casey', days: 6 },
  { title: 'Kernel update and restart, Linux servers', description: 'Two kernel weaknesses, one update. Restart in the maintenance window.', findings: ['Linux Kernel nf_tables', 'Linux Kernel OverlayFS'], assignee: 'morgan', days: 12 },
  { title: 'Upgrade Apache on the web servers', description: 'Move web-01 to web-08 to Apache 2.4.60.', findings: ['Apache 2.4.x < 2.4.56', 'Apache 2.4.x < 2.4.60'], assignee: 'casey', days: 4 },
  { title: 'Turn off TLS 1.0 and 1.1', description: 'Allow only TLS 1.2 and 1.3 on every public service.', findings: ['TLS Version 1.1', 'SSL Medium Strength'], assignee: 'casey', days: 25 },
  { title: 'Install the August Windows updates', description: 'Domain controllers first, then file servers and workstations.', findings: ['Windows Security Updates'], assignee: 'avery', days: 8 },
  { title: 'Upgrade PostgreSQL to 15.6', description: 'Minor version upgrade, one database host at a time.', findings: ['PostgreSQL 15.x'], assignee: 'morgan', days: 15 },
  { title: 'Upgrade Tomcat on the application servers', description: 'Move to 9.0.86 and remove the example files.', findings: ['Apache Tomcat 9.0.x', 'Apache Tomcat Default Files'], assignee: 'dana', days: 18 },
  { title: 'Require SMB and LDAP signing', description: 'One group policy for the whole domain.', findings: ['SMB Signing', 'LDAP Signing'], assignee: 'avery', days: 30 },
  { title: 'Send security headers from the shared proxy', description: 'HSTS and a content security policy for every site.', findings: ['HSTS Missing', 'Content Security Policy Missing'], assignee: 'linh', days: 34 },
]
export const approvals: { finding: string; status: 'accepted' | 'false_positive'; reason: string; text: string }[] = [
  { finding: 'SMB Signing Not Required', status: 'accepted', reason: 'risk_accepted', text: 'An old scanner in the warehouse cannot sign. It is replaced in March; until then only its subnet reaches this server.' },
  { finding: 'ICMP Timestamp', status: 'accepted', reason: 'wont_fix', text: 'The monitoring system uses these answers, and they tell an attacker nothing useful.' },
  { finding: 'SSL Certificate Cannot Be Trusted', status: 'false_positive', reason: 'detection_error', text: 'The certificate is signed by the internal authority, which the scanner does not know.' },
  { finding: 'curl 7.69', status: 'false_positive', reason: 'vulnerable_code_not_in_execute_path', text: 'curl is installed but no job on this server uses a SOCKS5 proxy.' },
  { finding: 'SSH Weak MAC', status: 'accepted', reason: 'compensating_control', text: 'SSH is reachable from the administration network only.' },
  { finding: 'Linux Kernel OverlayFS', status: 'accepted', reason: 'risk_accepted', text: 'No local users on this host; the kernel update is planned with the February restart.' },
]

// How the systems reach each other: what the attack paths follow.
export const links: [string, string, string][] = [
  ['partner.example.com', 'exposes', 'https://partner.example.com'],
  ['https://partner.example.com', 'runs_on', 'web-05.example.com'],
  ['web-05.example.com:443:tcp', 'load_balances', 'app-03.example.com'],
  ['app-03.example.com:8080:tcp', 'depends_on', 'orders-db'],
  ['shop.example.org', 'exposes', 'https://shop.example.org'],
  ['https://shop.example.org', 'runs_on', 'web-01.example.com'],
  ['web-01.example.com:443:tcp', 'load_balances', 'app-01.example.com'],
  ['app-01.example.com:8080:tcp', 'depends_on', 'orders-db'],
  ['pay.example.org', 'exposes', 'pay-01.example.org:8080:tcp'],
  ['pay-01.example.org:8080:tcp', 'depends_on', 'payments-db'],
  ['support.example.com', 'exposes', 'https://support.example.com'],
  ['https://support.example.com', 'runs_on', 'web-07.example.com'],
  ['careers.example.com', 'exposes', 'https://careers.example.com'],
  ['https://careers.example.com', 'runs_on', 'web-06.example.com'],
  ['vpn.example.net', 'exposes', 'gw-01.example.net:443:tcp'],
  ['gw-01.example.net:443:tcp', 'authenticates_to', 'dc-01.example.com:445:tcp'],
  ['dc-01.example.com:445:tcp', 'runs_on', 'dc-01.example.com'],
  ['orders-db', 'runs_on', 'orders-db-01.example.com'],
]
export const crownJewels = ['orders-db', 'dc-01.example.com']
