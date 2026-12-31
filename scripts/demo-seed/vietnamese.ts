// What people type into the platform, in Vietnamese, for the pictures of the
// Vietnamese console: names of campaigns, tasks and teams, descriptions,
// comments, decisions and the findings a tester wrote. Titles a scanner makes
// stay in English, as they do in a Vietnamese organization.
//
// toVietnamese() writes them into the scratch database before the pictures and
// toEnglish() puts the English ones back.

export const words: Record<string, string> = {
  // Teams and groups of assets
  'Application team': 'Nhóm ứng dụng',
  'Infrastructure team': 'Nhóm hạ tầng',
  'Payments team': 'Nhóm thanh toán',
  'Platform team': 'Nhóm nền tảng',
  'Workplace IT': 'Nhóm IT văn phòng',
  'Customer portal, public API and online shop': 'Cổng khách hàng, API công khai và cửa hàng trực tuyến',
  'Perimeter, servers and the cloud account': 'Vành đai mạng, máy chủ và tài khoản đám mây',
  'Customer-facing web': 'Web cho khách hàng',
  'Perimeter network': 'Vành đai mạng',
  'Source code': 'Mã nguồn',
  'Legacy systems': 'Hệ thống cũ',
  // Campaigns and tasks
  'Patch critical vulnerabilities': 'Vá lỗ hổng nghiêm trọng',
  'Close every critical vulnerability within the 15-day SLA.': 'Xử lý mọi lỗ hổng nghiêm trọng trong hạn 15 ngày.',
  'Upgrade vulnerable npm dependencies': 'Nâng cấp thư viện npm có lỗ hổng',
  'Bring lodash, axios, jsonwebtoken and next up to fixed versions in web-app.': 'Đưa lodash, axios, jsonwebtoken và next của web-app lên bản đã vá.',
  'Retire TLS 1.0 and 1.1': 'Ngừng dùng TLS 1.0 và 1.1',
  'Emergency patch: SSL-VPN gateways': 'Vá khẩn cấp: cổng SSL-VPN',
  'AWS account review': 'Rà soát tài khoản AWS',
  'Red team exercise 2027': 'Diễn tập red team 2027',
  'Supplier portal review': 'Rà soát cổng nhà cung cấp',
  'Upgrade FortiOS on vpn.example.net': 'Nâng cấp FortiOS trên vpn.example.net',
  'Update Jenkins on build.example.com': 'Cập nhật Jenkins trên build.example.com',
  'Patch OpenSSH on api.example.com': 'Vá OpenSSH trên api.example.com',
  'Update OpenSSH to 9.8p1': 'Cập nhật OpenSSH lên 9.8p1',
  'Kernel update and restart, Linux servers': 'Cập nhật kernel và khởi động lại máy chủ Linux',
  'Upgrade Apache on the web servers': 'Nâng cấp Apache trên các máy chủ web',
  'Turn off TLS 1.0 and 1.1': 'Tắt TLS 1.0 và 1.1',
  'Install the August Windows updates': 'Cài bản cập nhật Windows tháng 8',
  'Upgrade PostgreSQL to 15.6': 'Nâng cấp PostgreSQL lên 15.6',
  'Upgrade Tomcat on the application servers': 'Nâng cấp Tomcat trên các máy chủ ứng dụng',
  'Require SMB and LDAP signing': 'Bắt buộc ký SMB và LDAP',
  'Send security headers from the shared proxy': 'Gửi header bảo mật từ proxy dùng chung',
  // Penetration test
  'Q4 external penetration test': 'Pentest bên ngoài quý 4',
  'Annual test of the customer portal, the public API and the online shop.': 'Đợt kiểm thử hằng năm cho cổng khách hàng, API công khai và cửa hàng trực tuyến.',
  'Test authentication and authorization of the customer portal': 'Kiểm tra xác thực và phân quyền của cổng khách hàng',
  'Test the public API for broken object level authorization': 'Kiểm tra lỗi phân quyền theo đối tượng của API công khai',
  'Order API returns other customers’ orders (BOLA)': 'API đơn hàng trả về đơn của khách hàng khác (BOLA)',
  'Session cookie without SameSite attribute': 'Cookie phiên thiếu thuộc tính SameSite',
  'Password reset token reusable': 'Mã đặt lại mật khẩu dùng được nhiều lần',
  'Verbose error discloses framework version': 'Thông báo lỗi để lộ phiên bản framework',
  'Stored XSS in the support ticket subject': 'XSS lưu trữ trong tiêu đề phiếu hỗ trợ',
  // Scans
  'Weekly external surface': 'Bề mặt bên ngoài hằng tuần',
  'Daily perimeter': 'Vành đai mạng hằng ngày',
  'Shop web application': 'Ứng dụng web cửa hàng',
  'Server network': 'Mạng máy chủ',
  'Secondary site': 'Cơ sở thứ hai',
  'Customer portal web application': 'Ứng dụng web cổng khách hàng',
  // Scope
  'Corporate domain and every subdomain': 'Tên miền công ty và mọi tên miền con',
  'Online shop': 'Cửa hàng trực tuyến',
  'Remote access and legacy services': 'Truy cập từ xa và dịch vụ cũ',
  'Primary data center, public range': 'Trung tâm dữ liệu chính, dải công khai',
  'Secondary site, public range': 'Cơ sở thứ hai, dải công khai',
  'Internal build and database network': 'Mạng nội bộ cho build và cơ sở dữ liệu',
  'All repositories of the GitHub organization': 'Mọi kho mã của tổ chức trên GitHub',
  'AWS production account': 'Tài khoản AWS production',
  'Hosted by a partner; not ours to test.': 'Do đối tác vận hành, ta không được phép quét.',
  // Decisions, comments and results
  'Update installed; the next scan no longer finds it.': 'Đã cài bản cập nhật, lần quét sau không còn thấy.',
  'Blocked /.git/ in the nginx configuration of staging and redeployed.': 'Đã chặn /.git/ trong cấu hình nginx của staging và triển khai lại.',
  'Fix in review: the query now uses a parameterised statement.': 'Bản sửa đang được duyệt: truy vấn đã dùng tham số.',
  'Change is planned for the maintenance window on Thursday.': 'Thay đổi được xếp vào khung bảo trì thứ Năm.',
  'Test systems are updated; production follows after the weekend.': 'Máy thử nghiệm đã cập nhật, production làm sau cuối tuần.',
  // Dashboards
  Operations: 'Vận hành',
  Executive: 'Lãnh đạo',
  'Security leadership': 'Lãnh đạo bảo mật',
  // AI
  'The value of req.query.customer reaches the SQL text without a check or a parameter. Anyone who can open the order list can change the query and read other customers\' orders. Use a parameter for the customer, and check that the order list belongs to the person who asks.':
    'Giá trị req.query.customer đi thẳng vào câu SQL mà không được kiểm tra hay đưa qua tham số. Ai mở được danh sách đơn hàng cũng có thể đổi câu truy vấn và đọc đơn của khách hàng khác. Hãy đưa mã khách hàng qua tham số và kiểm tra danh sách đơn hàng thuộc về người yêu cầu.',
  'The certificate is signed by the internal authority of the organization, which the scanner does not know.': 'Chứng chỉ do CA nội bộ của tổ chức ký, máy quét không biết CA này.',
  'The answer holds only the time of the host. Nothing in the output shows a weakness.': 'Phản hồi chỉ chứa giờ của máy. Kết quả không cho thấy điểm yếu nào.',
  'The cookie only keeps the language of the page. It holds no session.': 'Cookie chỉ lưu ngôn ngữ của trang, không chứa phiên đăng nhập.',
  'The version in the header has no known vulnerability of its own.': 'Phiên bản trong header không có lỗ hổng đã biết.',
  'The weak algorithms are offered, but every client in the log chose a strong one.': 'Máy chủ có đưa ra thuật toán yếu, nhưng mọi máy khách trong log đều chọn thuật toán mạnh.',
  'The version is affected, but the output does not show whether a SOCKS5 proxy is used.': 'Phiên bản này bị ảnh hưởng, nhưng kết quả không cho biết có dùng proxy SOCKS5 hay không.',
  'The output does not show whether the group policy covers this host.': 'Kết quả không cho biết chính sách nhóm có áp dụng cho máy này hay không.',
  'The banner shows OpenSSH 8.9p1. The fix is in 9.8p1.': 'Banner cho thấy OpenSSH 8.9p1. Bản vá là 9.8p1.',
  'The server reports Apache 2.4.52 and uses mod_proxy.': 'Máy chủ báo Apache 2.4.52 và có dùng mod_proxy.',
  'The server reports Apache 2.4.57. The fix is in 2.4.60.': 'Máy chủ báo Apache 2.4.57. Bản vá là 2.4.60.',
  'The running kernel is older than the fixed one.': 'Kernel đang chạy cũ hơn bản đã vá.',
  'The server answers with version 15.4. The fix is in 15.6.': 'Máy chủ trả lời phiên bản 15.4. Bản vá là 15.6.',
  'The error page shows Tomcat 9.0.71. The fix is in 9.0.86.': 'Trang lỗi cho thấy Tomcat 9.0.71. Bản vá là 9.0.86.',
  'The response repeats the script without encoding it.': 'Phản hồi lặp lại đoạn script mà không mã hóa.',
  'The response allows an unknown origin together with credentials.': 'Phản hồi cho phép origin lạ kèm thông tin đăng nhập.',
  'The response has no Strict-Transport-Security header.': 'Phản hồi không có header Strict-Transport-Security.',
  'The recorded output shows the affected version.': 'Kết quả đã lưu cho thấy phiên bản bị ảnh hưởng.',
  'Backup file removed from the web server; the next check no longer finds it.': 'Đã xóa tệp sao lưu khỏi máy chủ web; lần kiểm tra sau không còn thấy.',
  'Reproduced from the scanner request.': 'Gửi lại yêu cầu của máy quét, kết quả vẫn như cũ.',
  'The request that showed the weakness no longer does.': 'Yêu cầu từng cho thấy điểm yếu nay không còn kết quả đó.',
  'The backup file is still served after the first fix.': 'Sau lần sửa đầu, máy chủ vẫn trả về tệp sao lưu.',
  'The backup file can be downloaded without signing in.': 'Ai cũng tải được tệp sao lưu mà không cần đăng nhập.',
  'What should we fix first this week?': 'Tuần này nên sửa gì trước?',
  'Start with these three. Each is critical, already used by attackers, and the first to pass its due date:': 'Hãy bắt đầu với ba phát hiện này. Cả ba đều nghiêm trọng, đã bị kẻ tấn công lợi dụng và đến hạn sớm nhất:',
}

// Where those texts are kept: a plain column, or text inside a longer one.
const whole = [
  'groups.name', 'groups.description', 'asset_groups.name', 'remediation_campaigns.name', 'remediation_campaigns.description', 'remediation_tasks.title',
  'pentest_campaigns.name', 'pentest_campaigns.description', 'findings.title', 'findings.resolution', 'finding_comments.content', 'scans.name',
  'scope_targets.description', 'scope_exclusions.reason', 'user_dashboards.name', 'ai_triage_results.analysis_summary', 'ai_assistant_conversations.title',
]
const inside = ['ai_assistant_messages.content', 'ai_triage_verdicts.reasons', 'pentest_campaigns.objectives', 'validation_evidence.evidence']

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
function sql(pairs: [string, string][]) {
  const values = pairs.map(([a, b]) => `(${q(a)}, ${q(b)})`).join(',\n')
  const out = [`CREATE TEMP TABLE demo_words (a text, b text);`, `INSERT INTO demo_words VALUES ${values};`]
  const cast = (t: string) => (/reasons|\.evidence/.test(t) ? '::jsonb' : /objectives/.test(t) ? '::text[]' : '')
  for (const w of whole) {
    const [t, c] = w.split('.')
    out.push(`UPDATE ${t} t SET ${c} = w.b FROM demo_words w WHERE t.${c} = w.a;`)
  }
  for (const w of inside) {
    const [t, c] = w.split('.')
    out.push(`DO $$ DECLARE w record; BEGIN FOR w IN SELECT * FROM demo_words LOOP UPDATE ${t} SET ${c} = replace(${c}::text, w.a, w.b)${cast(w)} WHERE position(w.a IN ${c}::text) > 0; END LOOP; END $$;`)
  }
  return out.join('\n')
}
export const toVietnamese = () => sql(Object.entries(words))
export const toEnglish = () => sql(Object.entries(words).map(([a, b]) => [b, a]))
