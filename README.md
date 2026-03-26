# 鍒€?V1

褰撳墠浠撳簱鏄?`鍒€ V1 鐨?monorepo 宸ョ▼锛屽寘鍚細

- `apps/web`锛氬墠绔〉闈笌浜や簰
- `apps/api`锛歂estJS API
- `packages/shared`锛氬叡浜被鍨嬩笌甯搁噺
- `prisma`锛氭暟鎹簱 schema

## 褰撳墠杩涘害

宸插畬鎴愶細

- 棣栭〉鍏ュ彛椤?- 姝ｅ紡鑱婂ぉ椤?- 鑱婂ぉ鍐呬笂浼犲脊灞?- 鍒嗘瀽澶勭悊涓〉
- 鑱婂ぉ鍐呮憳瑕佸崱
- 瀹屾暣鎶ュ憡椤?- 闅愮涓庤褰曢〉
- 鏈€灏忕櫥褰曟祦绋?- 鑱婂ぉ -> 涓婁紶 -> 鍒嗘瀽 -> 鎽樿鍗?-> 鎶ュ憡 -> 鍥炶亰澶?涓婚摼璺?- 鍚庣浠庡唴瀛樺瓨鍌ㄥ垏鍒?Prisma 浠ｇ爜缁撴瀯

褰撳墠鍚庣渚濊禆 PostgreSQL 鎵嶈兘鐪熸鎸佷箙鍖栬繍琛屻€?
## 鎶€鏈爤

- 鍓嶇锛歂ext.js + TypeScript
- 鍚庣锛歂estJS + TypeScript
- 鏁版嵁搴擄細PostgreSQL + Prisma
- 鐘舵€佺鐞嗭細Zustand
- 鏈嶅姟绔暟鎹姹傦細TanStack Query

## 鍚姩鍓嶅噯澶?
### 1. 瀹夎 Node.js

寤鸿浣跨敤 Node.js LTS锛屽苟纭繚 `node` 鍜?`npm` 鍙敤銆?
### 2. 鍑嗗鐜鍙橀噺

鎶婃牴鐩綍鐨?`.env.example` 澶嶅埗鎴?`.env`锛?
```powershell
Copy-Item .env.example .env
```

榛樿鐜鍙橀噺锛?
- `DATABASE_URL`锛氭湰鍦?PostgreSQL 杩炴帴涓?- `NEXT_PUBLIC_API_BASE_URL`锛氬墠绔闂悗绔?API 鐨勫湴鍧€
- OCR_PROVIDER锛歄CR 鎻愪緵鏂癸紝V1 榛樿 mock锛堟湰鍦板洖閫€璇嗗埆锛?
## 鏈湴鏁版嵁搴撳惎鍔?
### 鏂规 A锛氫綘鏈満宸茬粡瀹夎浜?PostgreSQL

璇风‘淇濓細

- PostgreSQL 宸插惎鍔?- 瀛樺湪鏁版嵁搴?`bieji_dev`
- 鐢ㄦ埛鍚?瀵嗙爜涓?`.env` 涓竴鑷?
### 鏂规 B锛氫娇鐢?Docker锛堟洿鐪佷簨锛屾帹鑽愶級

濡傛灉浣犵數鑴戣浜?Docker Desktop锛屽彲浠ュ湪椤圭洰鏍圭洰褰曟墽琛岋細

```powershell
docker compose up -d
```

杩欎細鍚姩涓€涓湰鍦?PostgreSQL锛?
- 绔彛锛歚5432`
- 鐢ㄦ埛鍚嶏細`postgres`
- 瀵嗙爜锛歚postgres`
- 鏁版嵁搴擄細`bieji_dev`

瀵瑰簲閰嶇疆宸茬粡鍐欏湪锛?
- `docker-compose.yml`

## 鍒濆鍖栨暟鎹簱缁撴瀯

绗竴娆″惎鍔ㄦ暟鎹簱鍚庯紝鍏堟妸 Prisma schema 鎺ㄥ埌鏁版嵁搴擄細

```powershell
npm run db:generate
npm run db:push
```

璇存槑锛?
- `db:generate`锛氱敓鎴?Prisma Client
- `db:push`锛氭寜褰撳墠 schema 鐩存帴鍒涘缓/鍚屾琛ㄧ粨鏋?
V1 闃舵鍏堢敤 `db push`锛屾瘮姝ｅ紡 migration 鏇寸渷浜嬨€?
## 瀹夎渚濊禆

```powershell
npm install
```

## 鏈湴鍚姩

### 鍚姩鍚庣

```powershell
npm run dev:api
```

榛樿鍦板潃锛?
- `http://localhost:3001/api/health`

### 鍚姩鍓嶇

```powershell
npm run dev:web
```

榛樿鍦板潃锛?
- `http://localhost:3000`

## 褰撳墠涓昏椤甸潰

- 棣栭〉鍏ュ彛椤碉細`/`
- 鐧诲綍椤碉細`/login`
- 姝ｅ紡鑱婂ぉ椤碉細`/chat/[conversationId]`
- 澶勭悊涓〉锛歚/chat/[conversationId]/processing/[analysisId]`
- 鎶ュ憡椤碉細`/report/[reportId]`
- 闅愮涓庤褰曢〉锛歚/privacy`

## 鎺ㄨ崘寮€鍙戦『搴?
1. 璺戣捣鏁版嵁搴?2. 璺戣捣鍓嶅悗绔?3. 楠岃瘉鐧诲綍 -> 棣栭〉鍏ュ彛椤?-> 姝ｅ紡鑱婂ぉ椤?4. 楠岃瘉鑱婂ぉ -> 涓婁紶 -> 鍒嗘瀽 -> 鎽樿鍗?-> 鎶ュ憡椤?5. 鏈€鍚庨獙璇侀殣绉佷笌鍒犻櫎閾捐矾

## 褰撳墠宸茬煡闄愬埗

- 鍥剧墖涓婁紶宸叉帴閫氾紝褰撳墠榛樿璧?`OCR_PROVIDER=mock` 鐨勬湰鍦板洖閫€璇嗗埆锛屽悗缁彲鏇挎崲涓虹湡瀹?OCR 鏈嶅姟
- 鐧诲綍娴佺▼鏄渶灏?mock 閫昏緫
- 杩樻病鏈変細璇濆垪琛?/ 鎶ュ憡鍘嗗彶鍒楄〃
- 杩樻病鏈夐暱鏈熻蹇?

