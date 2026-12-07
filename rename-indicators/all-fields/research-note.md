# 학과 개명 요인분석

> **탐색 분석.** 이듬해까지 학과를 일대일로 연결한 93,507건 중 세 지표를 함께 관측한 43,121건(46.1%)으로 분석했다. 포함 집단에서는 2,007/43,121건(4.65%), 제외 집단에서는 2,499/50,386건(4.96%)이 개명했다. 공시상 의학의 완전사례는 0건이다.
>
> 학교·연도·대계열을 반영한 추가 설명력은 ΔR² = 0.0043이고, 당시 공개된 세 지표를 갖춘 별도 표본 43,305건에서 학습에 쓰지 않은 대학을 검증한 R²는 −0.0063이었다. 관측된 집단에서 중도탈락률과 개명이 약하게 연관됐지만 이 결과를 전국 학과의 개명 원인이나 새로운 대학의 예측에 일반화하기는 어렵다.

## 질문

신입생을 덜 충원하거나 재학생 이탈이 많은 학과가 이름을 바꾸는가? **올해의 지표와 이듬해 개명**을 보는 것과 **여러 해에 걸쳐 어떤 학과가 더 자주 개명했는지**를 보는 것은 서로 다른 질문이다. 대학알리미에서 이듬해 학과가 일대일로 이어지고 세 지표를 모두 관측한 해로 비교 범위를 맞췄다. [교육부 신입생 충원 원자료](https://www.data.go.kr/data/15163924/fileData.do) · [교육부 중도탈락 원자료](https://www.data.go.kr/data/15164570/fileData.do)

## 표본에서 빠진 기록

공학은 23,285건 중 8,879건(38.1%), 자연과학은 18,345건 중 9,934건(54.2%)에서 세 지표를 함께 관측했다. 지표별로는 취업률을 쓸 수 없는 기록이 40,838건으로 가장 많았고, 이 중 39,118건은 학과코드에 대응하는 취업 공시 행이 없었다. 충원율은 23,920건, 중도탈락률은 8,993건이 빠졌다. 한 기록에서 여러 지표가 함께 빠질 수 있다. [계열별 포함·제외 집단 비교](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/#coverage)

## 관측

| 비교 단위 | 중도탈락률과 개명의 Pearson r | 세 지표의 R² |
|---|---:|---:|
| 학과·연도 43,121건에서 이듬해 개명 여부 | .095 | .0102 |
| 3개 연도 이상 관측한 학과 5,222곳에서 기간 평균 중도탈락률과 개명 빈도 | .152 | .0257 |

연간 분석은 189개 대학에서 2014–2024년 실적과 2015–2025년 개명 2,007건을 연결했다. 개명 여부와 충원율의 상관은 −.038, 취업률과의 상관은 .013이었다. 다년 분석의 개명 빈도는 학과마다 **개명 횟수 ÷ 세 지표를 모두 관측한 연간 전이 수**로 계산했다. 학과별 관측 기간은 3~11년이다. [연간 상관행렬](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/matrices.csv) · [다년 상관](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/frequency_correlations.csv) · [다년 R²](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/frequency_models.csv)

## 해석

대학·연도·대계열 차이를 먼저 반영하면 개명 여부의 R²는 .0549였다. 세 지표를 추가한 뒤에는 .0592로, 설명한 변동이 **0.43%p** 늘었다. 같은 모형에서 중도탈락률 10%p 차이는 이듬해 개명 확률 **4.55%p 차이**와 연결됐다(학교 군집 95% 구간 3.10~5.99%p). 수도권과 비수도권에서도 중도탈락률과 개명 여부의 단순상관은 각각 .101과 .087이었다. 두 지역의 차이 자체는 검정하지 않았다. [회귀계수·구간](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/coefficients.csv) · [지역별 R²](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/models.csv)

## 대안 설명

대학이 여러 학과를 한꺼번에 개편하거나 학부·전공 표기 방식을 바꿔도 개명은 늘 수 있다. 실제로 연간 개명 2,007건 중 조직 표기 등을 정리한 뒤 핵심 명칭의 의미거리까지 달라진 사례는 **896건**이었다. 또 공시상 의학 대계열은 일대일 전이 758건 중 세 지표를 동시에 관측한 해가 없어 따로 추정할 수 없었다. 관측 기간과 분모가 달라지면 같은 제도적 과정도 다른 수치로 나타날 수 있다. [계열별 관측 범위](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/fields.csv) · [비교 집단과 분모가 측정에 미치는 영향을 검토한 연구](https://sociologicalscience.com/download/vol-7/august/SocSci_v7_314to341.pdf)

## 검증

**이미 확인한 것.** 당시 연말까지 공시된 지표만 쓰고 한 대학의 자료가 학습·검증에 동시에 들어가지 않게 나누자, 지표만 사용한 개명 모형의 검증 R²는 −.0063이었다. 새 대학의 개명을 미리 예측하는 용도로 쓸 근거는 약하다. [공시 시점·학교 분리 검증](https://gahyoun.github.io/korea-university-department-evolution/rename-indicators/all-fields/models.csv)

**다음에 확인할 것.** 같은 대학·분야·시기에 중도탈락률이 비슷했던 개명 학과와 명칭 유지 학과를 짝지어, 학칙 개정안의 최초 발의일·모집단위 개편·교육과정표를 대조한다. 개명 결정이 지표 악화보다 앞섰거나 대학 전체가 동시에 표기를 바꿨다면, 학생 이탈이 개명을 촉발했다는 설명은 약해진다.
