var ARCH = {
  nulbom: {
    tour: '통화 한 건 따라가기',
    path: ['roster', 'sched', 'judge', 'dial', 'phone', 'stream', 'stt', 'llm', 'tts', 'rec', 'echo', 'metric', 'asr', 'score', 'db', 'app', 'push'],
    beds: [
      { t: '명부', n: [
        { id: 'roster', ic: 'rds.png', t: '어르신 명부', s: 'RDS PostgreSQL', what: '통화 시각과 전화 동의 여부 보관.', why: '동의는 보호자가 어르신 연결을 확인하는 순간에만 기록. 어르신이 가입만 해서는 전화가 나가지 않음.' }
      ] },
      { t: '발신 자동화', e: 'Call Automation Layer', v: 'roster sched', ar: '>><', n: [
        { id: 'sched', ic: 'clock.png', t: '스케줄러', s: 'Python, 60초마다', what: '60초마다 명부를 보고 걸 시각이 된 어르신을 찾음.', why: '서버가 잠시 꺼져도 30분 안이면 걸고, 넘으면 건너뜀. 건너뛴 날은 "안 받음"이 아니라 "안 건 것"이라 점수에 섞지 않음.' },
        { id: 'judge', ic: 'check.png', t: '판정', s: '시각, 동의, 중복 방지', what: '시각과 동의, 중복 여부를 확인하고 발신을 결정.', why: '동시 통화 한도(1통)에 걸리면 실패로 남기지 않고 다음 차례에 다시 발신.' },
        { id: 'dial', ic: 'clawops.png', t: '발신', s: 'ClawOps API', what: '국내 070 번호로 전화 발신.', why: '통화 중 소리를 우리 서버로 바로 받을 수 있고, 어르신 쪽 소리만 따로 들어옴.', drop: [['Twilio', '해외 번호로 떠서 어르신이 받지 않을 가능성'], ['Asterisk', '소리가 이미 나뉘어 들어와 직접 구축할 이유가 없어짐']] },
        { id: 'manual', ic: 'app.png', t: '수동 요청', s: "앱 '통화하기'", what: '정해진 시각이 아니어도 바로 발신.', why: '버튼은 통화가 아니라 "전화를 걸어 달라"는 신호. 대화는 언제나 전화망에서 진행.' }
      ] },
      { t: '전화망', v: 'dial phone', n: [
        { id: 'phone', ic: 'phone.png', t: '어르신 전화', s: '받으면 시작', what: '평소 쓰던 전화기로 받기만 하면 대화 시작. 설치도 로그인도 없음.', why: '앱은 눌러야 기록이 남아, 가장 위험한 분이 가장 적게 기록됨. 전화는 먼저 찾아가고, 안 받은 것도 정보가 됨.', drop: [['앱 안 음성 대화', '음질과 비용은 좋지만 어르신이 앱을 설치해야 함']] }
      ] },
      { t: '실시간 대화', e: 'Real-time Layer', x: '통화 중', v: 'phone stream', ar: '>>>', n: [
        { id: 'stream', ic: 'ec2.png', t: '스트림', s: 'FastAPI, EC2', what: '통화 소리를 WebSocket으로 주고받는 서버.', why: '소리 조각이 20ms마다, 1초에 50번 도착. 통화 내내 연결을 붙들고 있는 프로세스가 필요.', drop: [['Lambda', '1초에 50번 들어오는 소리 처리에 맞지 않음']] },
        { id: 'stt', ic: 'clova.png', t: '듣기', s: 'CLOVA Speech', what: '어르신 한마디가 끝나면 글로 변환.', why: '말이 끝난 뒤에 부르므로 한마디가 통째로 손에 있음. 단문 인식으로 충분.', drop: [['gRPC 스트리밍 인식', '얻는 것 없이 의존성만 늘어남']] },
        { id: 'llm', ic: 'clova.png', t: '답변', s: 'CLOVA Studio', what: '앞의 대화를 보고 한 문장, 30자 이하로 대답.', why: 'LLM이 맡는 일은 대화까지. 어르신의 상태를 평가하라는 지시는 넣지 않음.' },
        { id: 'tts', ic: 'prosody.png', t: '말하기', s: 'Prosody TTS', what: '대답을 목소리로 바꿔 전화로 전송.', why: '월 약 99,000원에서 19,800원으로 절감. 한도를 넘으면 과금이 아니라 정지. 8kHz 출력이 전화망과 맞아 변환도 불필요.', drop: [['CLOVA Voice', '월 정액 약 99,000원'], ['Polly', '수업 계정에서 권한 거부']] }
      ] },
      { t: '기록', v: 'stream rec', side: 1, ar: '>', label: '1분마다', n: [
        { id: 'rec', ic: 'ec2.png', t: '통화 기록', s: '녹음, AI가 말한 구간', what: '통화가 끝나면 녹음과 AI 발화 구간을 서버에 저장.', why: '종료 신호 세 개(소켓, 웹훅, 시간 초과)를 한 곳에서 처리. 순서가 바뀌거나 두 번 와도 결과는 같음.' },
        { id: 's3', ic: 's3.png', t: 'S3 보관', s: 'Amazon S3, 30일 뒤 삭제', what: '1분마다 올리는 백업. 분석에는 쓰지 않음.', why: '분석은 서버에 있는 녹음을 바로 읽어, 업로드가 늦어도 점수에 영향 없음. 서버가 켜질 때 실제로 한 번 써 보고 권한 오류를 바로 확인.' }
      ] },
      { t: '내용 분석', e: 'Content Analysis Layer', x: '통화 직후, LLM 없음', v: 'rec echo', side: 1, ar: '>><', under: 'metric', n: [
        { id: 'echo', ic: 'filter.png', t: '에코 제거', s: 'Python, NumPy', what: 'AI 목소리가 되울려 들어온 구간을 어르신 발화에서 뺌.', why: '에코가 섞이면 말수가 실제보다 많게 나옴. 잘라낸 양이 많으면 "품질 낮음"으로 표시.' },
        { id: 'metric', ic: 'chart.png', t: '지표 4개', s: '발화, 지연, 부정, 미응답', what: '통화에서 잰 값 네 개. 배점은 35, 25, 20, 20점.', why: '누가 언제 다시 재도 같은 값이 나오는 것만 사용.' },
        { id: 'score', ic: 'gauge.png', t: '점수, 등급', s: '정상, 주의, 경고', what: '30점부터 주의, 60점부터 경고.', why: 'LLM도, 네트워크도, 시계도 들어가지 않는 순수 함수. 같은 녹음은 언제나 같은 점수.', drop: [['LLM 채점', '같은 대화에 오늘 62점, 내일 71점이 나올 수 있음']] },
        { id: 'base', ic: 'rds.png', t: '기준선', s: '직전 14통 평균', what: '그 어르신의 평소 값. 저장하지 않고 매번 DB에서 계산.', why: '원래 말수가 적은 분과 갑자기 줄어든 분은 다름. 저장해 두면 갱신을 빠뜨렸을 때 점수만 조용히 틀림.' },
        { id: 'asr', ic: 'clova.png', t: '전사', s: 'CLOVA Speech', what: '녹음 전체를 한 번에 글로 바꿔 부정 표현을 셈.', why: '조각으로 자르면 "안"과 "아파요" 사이가 끊겨 뜻이 뒤집힘.', drop: [['통화 중 전사 재사용', '소리가 잘린 위치에 따라 결과가 달라짐']] }
      ] },
      { t: '결과', fork: 'score', n: [
        { id: 'db', ic: 'rds.png', t: '결과 저장', s: 'RDS PostgreSQL', what: '점수, 지표, 대화, 요약 저장.', why: '규칙으로 낸 점수와 LLM이 쓴 요약은 서로 다른 표에 보관. 대화 원문과 요약은 30일 뒤 삭제.' },
        { id: 'app', ic: 'app.png', t: '보호자 앱', s: 'Flutter, 화면은 팀원', what: '점수와 요약, 대화 원문 확인.', why: '대화 원문 공유는 별도 동의. 동의가 없으면 요약과 점수만 표시.' },
        { id: 'push', ic: 'bell.png', t: '알림', s: 'FCM 푸시', what: '주의, 미응답, 위급 표현을 보호자에게 전송.', why: '알림 한 건이 실패해도 통화 종료와 점수 저장은 막히지 않도록 분리.' }
      ] },
      { t: '앱 채팅', e: 'App Chat Layer', x: '통화와 별개', up: 'urgent push', label: '위급 표현은 동의 없이도 알림', ar: '>>>', n: [
        { id: 'eapp', ic: 'app.png', t: '어르신 앱', s: '글로 대화', what: '전화 대신 글로 나누는 대화. 번역과 소리 듣기 지원.', why: '통화와 분리되어 위험 점수에는 쓰지 않음.' },
        { id: 'chat', ic: 'ec2.png', t: '채팅 API', s: 'FastAPI', what: '대화를 저장하고 LLM 호출.', why: '통화와 같은 보관 기준 적용.' },
        { id: 'gw', ic: 'ai', t: 'LLM 게이트웨이', s: '답변, 번역, 요약', what: '채팅 대답과 번역, 요약 생성.', why: '사용 한도가 걸린 키로만 호출해 과금 사고 차단.' },
        { id: 'urgent', ic: 'bell.png', t: '위급 감지', s: '규칙 기반', what: '정해 둔 위급 표현을 찾아 보호자에게 알림.', why: 'AI 판단에 맡기지 않음. 위급 표현은 공유 동의가 없어도 전달.' }
      ] }
    ]
  },
  littleboss: {
    tour: '문서 한 장 따라가기',
    path: ['web', 's3', 'ext', 'textract', 'ana', 'bedrock', 'exec', 'page', 'cal', 'db', 'push'],
    beds: [
      { t: '화면', n: [
        { id: 'web', ic: 'lb_up.png', t: '서류 업로드', s: 'User Client', what: '브라우저가 S3로 파일을 직접 전송. Slack에 올린 파일도 같은 경로로 처리.', why: 'API Gateway는 한 번에 10MB까지만 통과. 파일 이름과 종류만 보내 임시 주소를 받고, 파일은 그 주소로 전송.', drop: [['서버를 거쳐 업로드', '10MB를 넘는 공고문을 올릴 수 없음']] }
      ] },
      { t: '원본 보관', v: 'web s3', n: [
        { id: 's3', ic: 'lb_s3.png', t: 'AWS S3', s: '원본 문서 저장', what: '원본 문서를 최대 50MB까지 보관.', why: '파일이 도착하면 다음 함수가 자동으로 실행.' }
      ] },
      { t: '글자 추출', e: 'Data Processing Layer', v: 's3 ext', ar: '>', n: [
        { id: 'ext', ic: 'lb_gear.png', t: 'Lambda: OCR', s: '파일 종류별로 처리', what: '글자가 들어 있는 PDF와 DOCX, HWPX는 그대로 읽고, 나머지만 OCR로 전달.', why: '공고문 대부분이 디지털 PDF. 글자를 바로 읽으면 OCR 오차가 없음.', drop: [['모든 문서에 OCR', '비용이 늘고 한글 오차가 생김']] },
        { id: 'textract', ic: 'lb_eye.png', t: 'Amazon Textract', s: '스캔본과 사진만', what: '글자 정보가 없는 문서만 OCR로 처리.', why: 'S3 파일을 직접 읽어 함수가 파일 본문을 메모리에 올리지 않음.' }
      ] },
      { t: 'AI 분석', e: 'AI Intelligence Layer', v: 'ext ana', ar: '>', n: [
        { id: 'ana', ic: 'lb_brain.png', t: 'Lambda: AI Analyzer', s: '문맥 분석 요청', what: '문서 글자와 출력 형식을 모델에 전달하고 응답을 확인.', why: '문서 종류, 요약, 마감일, 준비 서류, 일정을 정해진 JSON으로만 받음. 응답이 깨지면 코드블록 제거, JSON 범위만 다시 읽기, 기본값 순서로 처리.' },
        { id: 'bedrock', ic: 'lb_bot.png', t: 'Amazon Bedrock', s: 'Claude Haiku 4.5', what: '공고문에서 날짜와 서류, 일정을 찾아 정리.', why: '긴 추론보다 정해진 항목을 뽑는 일이라 가볍고 빠른 모델로 충분. IAM 역할로 불러 API 키를 보관하지 않음.', drop: [['상위 모델', '추출 작업에는 응답이 느리고 비용이 큼']] }
      ] },
      { t: '결과 처리', v: 'ana exec', ar: ' >', n: [null,
        { id: 'exec', ic: 'lb_exec.png', t: 'Lambda: Executor', s: '결과 처리 및 분기', what: '분석 결과를 캘린더 등록과 체크리스트로 나눠 처리.', why: '완료 처리한 문서는 마감 알림에서 자동으로 제외.' },
        { id: 'page', ic: 'lb_web.png', t: '웹 화면', s: 'GitHub Pages', what: '마감일과 요약, 체크리스트 확인.', why: '정적 파일이라 화면 쪽에도 서버가 없음. 홈 화면에 설치해 앱처럼 사용.' }
      ] },
      { t: '할 일로 바꾸기', fork: 'exec', n: [
        { id: 'cal', ic: 'lb_cal.png', t: 'Google Calendar', s: '일정 자동 등록', what: '찾은 일정을 개인 캘린더에 등록.', why: '앱을 지우거나 알림을 꺼도 일정은 캘린더에 남음.' },
        { id: 'db', ic: 'lb_list.png', t: 'DynamoDB', s: '체크리스트 저장', what: '분석 결과와 체크리스트, 사용자 정보 저장.', why: '문서마다 마감일과 서류 개수가 다르고, 조회는 "내 문서 목록"이 대부분. 비밀번호는 해시에 KMS로 잠근 값을 더해 보호.', drop: [['RDS', '조인이 필요 없고, 쓰지 않을 때도 비용 발생']] },
        { id: 'push', ic: 'lb_bell.png', t: 'SNS, 웹 푸시', s: '알림 발송', what: '분석이 끝나면 메일, 마감 7일·3일·1일 전에는 웹 푸시.', why: '매일 09시에 한 번 훑어 해당 문서만 알림. 메일은 토픽 하나에 사용자별 필터를 걸어 해당 사용자에게만 전송.', drop: [['문서마다 예약 생성', '문서 수만큼 관리할 예약이 늘어남']] }
      ] }
    ]
  }
};
