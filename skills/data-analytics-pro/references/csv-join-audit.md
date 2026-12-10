# CSV 결합 전 품질 검산
공식 근거 C2-S03. 두 CSV의 실제 키별 빈도와 왼쪽 숫자 합계를 사용하여 정확한 문자열 키 기준 left join의 예상 결과를 독립적으로 계산한다. 실제 join 결과를 메모리에 펼치거나 raw rows를 내보내지 않는다.

```text
python scripts/audit-csv-join.py left.csv right.csv --left-key id --right-key code --measure amount --relationship many-to-one
```
지원 관계는 one-to-one, many-to-one, one-to-many. 각 파일 최대 16 MiB/100000행/512열. UTF-8 BOM 기본, cp949 옵션, comma/tab/semicolon 구분자. 키는 정확한 문자열로 비교하므로 001과 1은 다르다. 빈/공백 키는 결합 자체를 차단한다. 두 파일의 인코딩과 구분자는 동일해야 한다.

- 양쪽 행 수, 중복 행 수(각 키 최초 행 이후), 결측 키, 왼쪽 숫자 오류, 양쪽 미매칭 행 수를 검사. 미매칭 집계는 nonblank 키 기준이다.
- 관계 위반, 빈 입력, 결측 키 또는 잘못된 숫자일 때 BLOCKED: 예상 결합 행 수/합계를 제공하지 않는다.
- 허용 계약에서 각 왼쪽 키의 오른쪽 매칭 수가 0이면 1, 있으면 매칭 수를 곱해 예상 left join 행 수와 왼쪽 지표 합계를 구한다. 숫자는 부호 허용, 정수 부분 최대 18자리/소수 6자리, Decimal 정밀도 50으로 계산.
- 미매칭 또는 행 증가/지표 증가가 있으면 REVIEW_REQUIRED. one-to-many 자체가 오류라는 뜻이 아니라 왼쪽 grain의 합계 중복 위험을 검토하라는 의미다. 금액/수량 단위·업무 정의가 서로 맞는지는 별도 확인한다.
- CHECKS_PASS는 관계와 행 수/지표 합계 보존이 확인된 제한 계약의 통과. 실제 결과 파일 또는 업무 데이터 의미가 검증되었다는 뜻이 아니다. 종료 0/2/1은 각각 통과/차단 또는 검토 필요/실행 오류.
- 다중 키, many-to-many, 날짜 정규화, fuzzy match, 실제 데이터 결합 파일 생성, 큰 데이터는 별도 검증된 엔진 사용. pandas 등으로 실제 결합할 때에도 validate/indicator 및 null matching 동작을 확인하고 결과를 이 독립 검산과 비교한다. 원본 두 파일은 변경하지 않는다.
