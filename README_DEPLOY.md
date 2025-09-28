
# where2meet-kr (대한민국 행정경계 실데이터 자동로딩판)

## 한 줄 요약
배포만 하면 한국 행정경계(시/도, 시/군/구, 읍/면/동)를 **클릭 한 번으로** 로딩하는 공간 조율 웹앱입니다. 데이터 파일을 직접 넣지 않아도, 신뢰 가능한 공개 출처에서 클라이언트가 원격 GeoJSON을 가져옵니다.

## 데이터 출처
- 시/도(광역): Highcharts mapdata KR admin1 GeoJSON — `https://code.highcharts.com/mapdata/countries/kr/kr-all.geo.json`
- 시/군/구: southkorea/southkorea-maps KOSTAT 2013 GeoJSON — `https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2013/geojson/skorea-municipalities-2013-geo.json`
- 읍/면/동: vuski/admdongkor ver20250401 GeoJSON — `https://raw.githubusercontent.com/vuski/admdongkor/master/ver20250401/geojson/HangJeongDong_ver20250401.geojson`

> 출처 설명: Highcharts 컬렉션은 공개 접근 가능한 GeoJSON 링크를 제공합니다. southkorea-maps 는 KOSTAT(2013) 기반의 행정경계로 많이 활용되는 공개 저장소입니다. 읍/면/동은 admdongkor 저장소의 최신 버전을 사용합니다.

## 배포
1) 이 폴더를 GitHub에 올리고 Vercel에서 'New Project'로 연결  
2) 기본 도메인으로 즉시 서비스 (`vercel.json` 제공)  
3) Search Console 메타태그를 `public/index.html`에 추가 후 재배포 → `sitemap.xml` 제출

## 주의/팁
- 읍/면/동 GeoJSON은 수십 MB로 브라우저가 다소 무거울 수 있어, 체크박스로 **원할 때만** 로드하도록 되어 있습니다.
- 운영 전환 시에는 대용량 레이어는 **사전 타일링** 또는 **TopoJSON + Simplify** 사용을 권장합니다.
- 현재 서버리스 API 저장 방식은 인메모리(데모 용). 영구 저장은 DB 연결이 필요합니다.
