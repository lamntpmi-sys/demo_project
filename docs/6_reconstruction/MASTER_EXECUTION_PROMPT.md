# MASTER_EXECUTION_PROMPT

Copy/paste the prompt below into GitHub Copilot Chat on learner machines.

---

Bạn là Senior Engineer. Hãy dựng lại toàn bộ project Cloudflare Worker TypeScript từ bộ tài liệu trong folder docs hiện tại, không dùng placeholder, không để TODO.

Mục tiêu:
- Tái tạo đầy đủ project wrapper cho CustomGPT dùng Confluence + Jira.
- Tạo source code, OpenAPI schemas, guideline files, tests, và config để chạy được.

Nguồn duy nhất được phép dùng để suy luận:
- Toàn bộ file trong folder docs.

Yêu cầu bắt buộc:
1. Trước tiên phải đọc toàn bộ các file trong folder "docs" để nắm vững tất cả những mục đích, những yêu cầu, những ràng buộc, những logic và những tiêu chuẩn cần thiết.
2. Trong trường hợp tài liệu có sự xung đột, hoặc lệch thông tin, hoặc có những phần mô hồ, chưa rõ ràng thì ưu tiên đọc và tuân thủ theo thứ tự:
   - docs/6_reconstruction/RECONSTRUCTION_SPEC.md
   - docs/6_reconstruction/SOURCE_OPENAPI_PARITY_MATRIX.md
   - docs/3_technical/FUNCTION_REFERENCE.md
   - docs/2_functional/API_CONTRACT.md
   - docs/2_functional/GPT_ACTION_BEHAVIOR.md
   - docs/3_technical/OPENAPI_FOR_CUSTOM_GPT.md
   - docs/5_operations/ENV_BOOTSTRAP_GUIDE.md
   - docs/0_agent/PROJECT_VARIABLE_REGISTRY.md
3. Tạo đúng cây thư mục và file runtime theo RECONSTRUCTION_SPEC.
4. Code phải khớp parity 1:1 với các ràng buộc trong SOURCE_OPENAPI_PARITY_MATRIX.
5. Tạo đầy đủ OpenAPI specs và guideline cho CustomGPT theo docs, không được dùng schema sơ sài.
6. Giữ các default/max/min và mã lỗi đúng như tài liệu.
7. Chỉ hỗ trợ GET cho MVP (+ OPTIONS 204).
8. Chuẩn response envelope phải thống nhất toàn bộ route.
9. Tạo sẵn file môi trường ngay trong lượt sinh mã đầu tiên:
   - .dev.vars.example
   - .env.example
   - .dev.vars nếu cần cho local run
10. Tự sinh GPT_ACTION_SECRET sớm trong quá trình scaffold, ghi cùng một giá trị vào env file và đồng bộ với wrangler secret.
11. Giá trị cho ATLASSIAN_BASE_URL, CONFLUENCE_SPACE_KEY, JIRA_PROJECT_KEY_OR_ID, ATLASSIAN_EMAIL, ATLASSIAN_API_TOKEN chỉ được lấy từ docs/0_agent/PROJECT_VARIABLE_REGISTRY.md; các tài liệu khác chỉ dùng token tham chiếu.
12. Source code sinh ra phải dùng được cho bất kỳ domain Atlassian, Jira project key/id, Confluence space key nào khi thay giá trị trong registry.

Sau khi sinh mã xong, bắt buộc chạy:
- npm install
- npm test
- npm run -s typecheck

Nếu fail:
- Tự sửa cho đến khi pass hết.

Sau khi đã pass hết, dựa trên những Acceptance Checklist đã liệt kê, hãy tự động tìm cách thực hiện, kiểm tra để đảm bảo project đã hoàn thiện và hoạt động đúng.

Cuối cùng chỉ in ra:
1. Cây thư mục đã tạo.
2. Danh sách endpoint runtime.
3. Kết quả test/typecheck.
4. Kết quả audit dựa theo check list đã kiểm tra.
5. File env nào đã được tạo và GPT_ACTION_SECRET đã được đồng bộ như thế nào.
6. Các giá trị env nào đã được lấy từ registry.

Không được bỏ qua kiểm tra parity.
Nếu có điểm nào không rõ, ưu tiên SOURCE_OPENAPI_PARITY_MATRIX rồi đến FUNCTION_REFERENCE.

---
