# 데이터 품질 및 조인
근거 W5-S04/S05. 분석 전에 한 행이 무엇을 나타내는지(grain)와 키를 정의한다. 원본 데이터 수, 누락, 유일성, 중복 사유를 기록. pandas merge는 null key끼리 매칭될 수 있으며 validate/indicator로 관계와 미매칭을 검사할 수 있다. 설치 버전과 실제 코드에 적용.
가상 예시: 주문 1건에 품목 3건이 결합되면 주문 총액을 행마다 더하지 않는다. 품목 수준 합계와 주문 수준 합계의 기준을 분리한다.
선택 도구: node scripts/profile-data.mjs input.json. JSON {rows:[{id,numerator,denominator}],key:"id"}의 키 결측/중복과 숫자 필드 유효성, 정수 합계 및 전체 비율을 계산. 키 결측/중복 또는 invalid 수치가 있으면 ratio를 null로 차단한다. 실제 CSV 파싱, 소수/금액 정밀도, 조인, 통계는 제공하지 않는다.
