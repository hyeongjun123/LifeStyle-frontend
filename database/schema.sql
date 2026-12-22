/*
 * LifestyleShop 스키마 (PostgreSQL 16 + pgvector)
 * 원본: eXERD Oracle 포워드 엔지니어링(2026-12-08) → PostgreSQL로 변환
 * - NUMBER(19)→BIGINT, NUMBER(1~9)→INTEGER, NUMBER(10~14)→BIGINT, NUMBER(p,s)→NUMERIC(p,s)
 * - VARCHAR2(n CHAR)→VARCHAR(n), CLOB→TEXT, 시퀀스 기본값 nextval('seqXxx')
 * - Oracle의 제약조건용 유니크 인덱스(57개)는 PK·UNIQUE 제약이 자동으로 만들므로 생략
 * - 따옴표 없는 이름은 소문자로 저장됨 (tblMember → tblmember). SQL·JPA 모두 따옴표 없이 쓰면 동일하게 동작
 */

/* 시퀀스 (테이블 PK의 DEFAULT에서 사용) */
CREATE SEQUENCE seqMember START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqMemberOauth START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqCategory START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqBrand START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqProduct START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqProductOption START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqFurnitureSpec START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqProductImage START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqWishlist START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqCartItem START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqOrder START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqOrderItem START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqPayment START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqReview START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqReviewImage START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqAiUsage START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqVectorSync START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqProductColor START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqDeliveryAddress START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqMemberStatusHistory START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqTagGroup START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqCategoryTagGroup START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqTag START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqProductTag START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqOrderStatusHistory START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqAiPolicy START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqMaterial START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqProductMaterial START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqMeasure START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE seqSize START WITH 1 INCREMENT BY 1 NO CYCLE;

/* 회원 */
CREATE TABLE tblMember (
	memberId BIGINT DEFAULT nextval('seqMember') NOT NULL, /* 회원 번호 */
	email VARCHAR(254), /* 이메일 */
	name VARCHAR(100), /* 이름 */
	nickname VARCHAR(50), /* 닉네임 */
	phone VARCHAR(30), /* 휴대전화 */
	birthDate DATE, /* 생년월일 */
	role VARCHAR(20) NOT NULL, /* 권한 */
	status VARCHAR(20) NOT NULL, /* 회원 상태 */
	termsAgreedAt TIMESTAMP NOT NULL, /* 이용약관 동의 일시 */
	privacyAgreedAt TIMESTAMP NOT NULL, /* 개인정보 동의 일시 */
	marketingAgreed CHAR(1), /* 마케팅 수신 동의 여부 */
	createdAt TIMESTAMP NOT NULL, /* 가입 일시 */
	updatedAt TIMESTAMP NOT NULL, /* 수정 일시 */
	withdrawnAt TIMESTAMP, /* 탈퇴 일시 */
	lastLoginAt TIMESTAMP /* 최종 로그인 일시 */
);

COMMENT ON TABLE tblMember IS '회원';

COMMENT ON COLUMN tblMember.memberId IS '회원 번호';

COMMENT ON COLUMN tblMember.email IS '이메일';

COMMENT ON COLUMN tblMember.name IS '이름';

COMMENT ON COLUMN tblMember.nickname IS '닉네임';

COMMENT ON COLUMN tblMember.phone IS '휴대전화';

COMMENT ON COLUMN tblMember.birthDate IS '생년월일';

COMMENT ON COLUMN tblMember.role IS '권한';

COMMENT ON COLUMN tblMember.status IS '회원 상태';

COMMENT ON COLUMN tblMember.termsAgreedAt IS '이용약관 동의 일시';

COMMENT ON COLUMN tblMember.privacyAgreedAt IS '개인정보 동의 일시';

COMMENT ON COLUMN tblMember.marketingAgreed IS '마케팅 수신 동의 여부';

COMMENT ON COLUMN tblMember.createdAt IS '가입 일시';

COMMENT ON COLUMN tblMember.updatedAt IS '수정 일시';

COMMENT ON COLUMN tblMember.withdrawnAt IS '탈퇴 일시';

COMMENT ON COLUMN tblMember.lastLoginAt IS '최종 로그인 일시';

ALTER TABLE tblMember
	ADD
		CONSTRAINT PK01
		PRIMARY KEY (
			memberId
		);

ALTER TABLE tblMember
	ADD
		CONSTRAINT UQ01_1
		UNIQUE (
			nickname
		);

/* 소셜 계정 */
CREATE TABLE tblMemberOauth (
	memberOauthId BIGINT DEFAULT nextval('seqMemberOauth') NOT NULL, /* 소셜 계정 번호 */
	memberId BIGINT NOT NULL, /* 회원 번호 */
	provider VARCHAR(30) NOT NULL, /* 소셜 로그인 제공자 */
	providerUserId VARCHAR(255) NOT NULL, /* 소셜 계정 고유 식별자 */
	createdAt TIMESTAMP NOT NULL /* 연동 일시 */
);

COMMENT ON TABLE tblMemberOauth IS '소셜 계정';

COMMENT ON COLUMN tblMemberOauth.memberOauthId IS '소셜 계정 번호';

COMMENT ON COLUMN tblMemberOauth.memberId IS '회원 번호';

COMMENT ON COLUMN tblMemberOauth.provider IS '소셜 로그인 제공자';

COMMENT ON COLUMN tblMemberOauth.providerUserId IS '소셜 계정 고유 식별자';

COMMENT ON COLUMN tblMemberOauth.createdAt IS '연동 일시';

ALTER TABLE tblMemberOauth
	ADD
		CONSTRAINT PK02
		PRIMARY KEY (
			memberOauthId
		);

ALTER TABLE tblMemberOauth
	ADD
		CONSTRAINT UQ02_1
		UNIQUE (
			provider,
			providerUserId
		);

/* 카테고리 */
CREATE TABLE tblCategory (
	categoryId BIGINT DEFAULT nextval('seqCategory') NOT NULL, /* 카테고리 번호 */
	parentCategoryId BIGINT, /* 상위 카테고리 번호 */
	categoryName VARCHAR(100) NOT NULL, /* 카테고리명 */
	categoryType VARCHAR(20) NOT NULL, /* 상품 분류 */
	sortOrder INTEGER NOT NULL /* 정렬 순서 */
);

COMMENT ON TABLE tblCategory IS '카테고리';

COMMENT ON COLUMN tblCategory.categoryId IS '카테고리 번호';

COMMENT ON COLUMN tblCategory.parentCategoryId IS '상위 카테고리 번호';

COMMENT ON COLUMN tblCategory.categoryName IS '카테고리명';

COMMENT ON COLUMN tblCategory.categoryType IS '상품 분류';

COMMENT ON COLUMN tblCategory.sortOrder IS '정렬 순서';

ALTER TABLE tblCategory
	ADD
		CONSTRAINT PK03
		PRIMARY KEY (
			categoryId
		);

ALTER TABLE tblCategory
	ADD
		CONSTRAINT UK_tblCategory
		UNIQUE (
			categoryName,
			parentCategoryId
		);

/* 브랜드 */
CREATE TABLE tblBrand (
	brandId BIGINT DEFAULT nextval('seqBrand') NOT NULL, /* 브랜드 번호 */
	brandName VARCHAR(100) NOT NULL /* 브랜드명 */
);

COMMENT ON TABLE tblBrand IS '브랜드';

COMMENT ON COLUMN tblBrand.brandId IS '브랜드 번호';

COMMENT ON COLUMN tblBrand.brandName IS '브랜드명';

ALTER TABLE tblBrand
	ADD
		CONSTRAINT PK04
		PRIMARY KEY (
			brandId
		);

ALTER TABLE tblBrand
	ADD
		CONSTRAINT UQ04_1
		UNIQUE (
			brandName
		);

/* 상품 */
CREATE TABLE tblProduct (
	productId BIGINT DEFAULT nextval('seqProduct') NOT NULL, /* 상품 번호 */
	categoryId BIGINT NOT NULL, /* 카테고리 번호 */
	brandId BIGINT, /* 브랜드 번호 */
	productName VARCHAR(200) NOT NULL, /* 상품명 */
	description TEXT NOT NULL, /* 상품 설명 */
	basePrice BIGINT NOT NULL, /* 기본 가격 */
	saleStatus VARCHAR(20) NOT NULL, /* 판매 상태 */
	createdAt TIMESTAMP NOT NULL, /* 등록 일시 */
	updatedAt TIMESTAMP NOT NULL /* 수정 일시 */
);

COMMENT ON TABLE tblProduct IS '상품';

COMMENT ON COLUMN tblProduct.productId IS '상품 번호';

COMMENT ON COLUMN tblProduct.categoryId IS '카테고리 번호';

COMMENT ON COLUMN tblProduct.brandId IS '브랜드 번호';

COMMENT ON COLUMN tblProduct.productName IS '상품명';

COMMENT ON COLUMN tblProduct.description IS '상품 설명';

COMMENT ON COLUMN tblProduct.basePrice IS '기본 가격';

COMMENT ON COLUMN tblProduct.saleStatus IS '판매 상태';

COMMENT ON COLUMN tblProduct.createdAt IS '등록 일시';

COMMENT ON COLUMN tblProduct.updatedAt IS '수정 일시';

ALTER TABLE tblProduct
	ADD
		CONSTRAINT PK05
		PRIMARY KEY (
			productId
		);

/* 상품 옵션 */
CREATE TABLE tblProductOption (
	productOptionId BIGINT DEFAULT nextval('seqProductOption') NOT NULL, /* 상품 옵션 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	productColorId BIGINT, /* 상품 색상 번호 */
	sizeId BIGINT, /* 사이즈 번호 */
	optionName VARCHAR(200) NOT NULL, /* 옵션명 */
	priceAdjustment BIGINT NOT NULL, /* 추가 금액 */
	stock BIGINT NOT NULL, /* 재고 수량 */
	optionStatus VARCHAR(20) NOT NULL, /* 옵션 상태 */
	enabled CHAR(1) NOT NULL /* 사용 여부 */
);

COMMENT ON TABLE tblProductOption IS '상품 옵션';

COMMENT ON COLUMN tblProductOption.productOptionId IS '상품 옵션 번호';

COMMENT ON COLUMN tblProductOption.productId IS '상품 번호';

COMMENT ON COLUMN tblProductOption.productColorId IS '상품 색상 번호';

COMMENT ON COLUMN tblProductOption.sizeId IS '사이즈 번호';

COMMENT ON COLUMN tblProductOption.optionName IS '옵션명';

COMMENT ON COLUMN tblProductOption.priceAdjustment IS '추가 금액';

COMMENT ON COLUMN tblProductOption.stock IS '재고 수량';

COMMENT ON COLUMN tblProductOption.optionStatus IS '옵션 상태';

COMMENT ON COLUMN tblProductOption.enabled IS '사용 여부';

ALTER TABLE tblProductOption
	ADD
		CONSTRAINT PK06
		PRIMARY KEY (
			productOptionId
		);

ALTER TABLE tblProductOption
	ADD
		CONSTRAINT UQ06_1
		UNIQUE (
			productId,
			optionName
		);

/* 가구 규격 */
CREATE TABLE tblFurnitureSpec (
	furnitureSpecId BIGINT DEFAULT nextval('seqFurnitureSpec') NOT NULL, /* 가구 규격 번호 */
	productOptionId BIGINT NOT NULL, /* 상품 옵션 번호 */
	widthMm NUMERIC(10,2) NOT NULL, /* 가로 길이 */
	depthMm NUMERIC(10,2) NOT NULL, /* 깊이 길이 */
	heightMm NUMERIC(10,2) NOT NULL, /* 높이 길이 */
	modelPath VARCHAR(500) /* 가구 모델 파일 경로 */
);

COMMENT ON TABLE tblFurnitureSpec IS '가구 규격';

COMMENT ON COLUMN tblFurnitureSpec.furnitureSpecId IS '가구 규격 번호';

COMMENT ON COLUMN tblFurnitureSpec.productOptionId IS '상품 옵션 번호';

COMMENT ON COLUMN tblFurnitureSpec.widthMm IS '가로 길이';

COMMENT ON COLUMN tblFurnitureSpec.depthMm IS '깊이 길이';

COMMENT ON COLUMN tblFurnitureSpec.heightMm IS '높이 길이';

COMMENT ON COLUMN tblFurnitureSpec.modelPath IS '가구 모델 파일 경로';

ALTER TABLE tblFurnitureSpec
	ADD
		CONSTRAINT PK07
		PRIMARY KEY (
			furnitureSpecId
		);

ALTER TABLE tblFurnitureSpec
	ADD
		CONSTRAINT UQ07_1
		UNIQUE (
			productOptionId
		);

/* 상품 이미지 */
CREATE TABLE tblProductImage (
	productImageId BIGINT DEFAULT nextval('seqProductImage') NOT NULL, /* 상품 이미지 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	productOptionId BIGINT, /* 상품 옵션 번호 */
	productColorId BIGINT, /* 상품 색상 번호 */
	imagePath VARCHAR(500) NOT NULL, /* 이미지 주소 */
	imageType VARCHAR(20) NOT NULL, /* 이미지 용도 */
	sortOrder INTEGER NOT NULL, /* 정렬 순서 */
	createdAt TIMESTAMP NOT NULL /* 등록 일시 */
);

COMMENT ON TABLE tblProductImage IS '상품 이미지';

COMMENT ON COLUMN tblProductImage.productImageId IS '상품 이미지 번호';

COMMENT ON COLUMN tblProductImage.productId IS '상품 번호';

COMMENT ON COLUMN tblProductImage.productOptionId IS '상품 옵션 번호';

COMMENT ON COLUMN tblProductImage.productColorId IS '상품 색상 번호';

COMMENT ON COLUMN tblProductImage.imagePath IS '이미지 주소';

COMMENT ON COLUMN tblProductImage.imageType IS '이미지 용도';

COMMENT ON COLUMN tblProductImage.sortOrder IS '정렬 순서';

COMMENT ON COLUMN tblProductImage.createdAt IS '등록 일시';

ALTER TABLE tblProductImage
	ADD
		CONSTRAINT PK08
		PRIMARY KEY (
			productImageId
		);

/* 찜 */
CREATE TABLE tblWishlist (
	wishlistId BIGINT DEFAULT nextval('seqWishlist') NOT NULL, /* 찜 번호 */
	memberId BIGINT NOT NULL, /* 회원 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	createdAt TIMESTAMP NOT NULL /* 등록 일시 */
);

COMMENT ON TABLE tblWishlist IS '찜';

COMMENT ON COLUMN tblWishlist.wishlistId IS '찜 번호';

COMMENT ON COLUMN tblWishlist.memberId IS '회원 번호';

COMMENT ON COLUMN tblWishlist.productId IS '상품 번호';

COMMENT ON COLUMN tblWishlist.createdAt IS '등록 일시';

ALTER TABLE tblWishlist
	ADD
		CONSTRAINT PK09
		PRIMARY KEY (
			wishlistId
		);

ALTER TABLE tblWishlist
	ADD
		CONSTRAINT UQ09_1
		UNIQUE (
			memberId,
			productId
		);

/* 장바구니 상품 */
CREATE TABLE tblCartItem (
	cartItemId BIGINT DEFAULT nextval('seqCartItem') NOT NULL, /* 장바구니 상품 번호 */
	memberId BIGINT NOT NULL, /* 회원 번호 */
	productOptionId BIGINT NOT NULL, /* 상품 옵션 번호 */
	quantity BIGINT NOT NULL, /* 수량 */
	createdAt TIMESTAMP NOT NULL /* 등록 일시 */
);

COMMENT ON TABLE tblCartItem IS '장바구니 상품';

COMMENT ON COLUMN tblCartItem.cartItemId IS '장바구니 상품 번호';

COMMENT ON COLUMN tblCartItem.memberId IS '회원 번호';

COMMENT ON COLUMN tblCartItem.productOptionId IS '상품 옵션 번호';

COMMENT ON COLUMN tblCartItem.quantity IS '수량';

COMMENT ON COLUMN tblCartItem.createdAt IS '등록 일시';

ALTER TABLE tblCartItem
	ADD
		CONSTRAINT PK10
		PRIMARY KEY (
			cartItemId
		);

ALTER TABLE tblCartItem
	ADD
		CONSTRAINT UQ10_1
		UNIQUE (
			memberId,
			productOptionId
		);

/* 주문 */
CREATE TABLE tblOrder (
	orderId BIGINT DEFAULT nextval('seqOrder') NOT NULL, /* 주문 번호 */
	memberId BIGINT NOT NULL, /* 회원 번호 */
	requestKey VARCHAR(100) NOT NULL, /* 결제 요청 식별자 */
	requestHash VARCHAR(128) NOT NULL, /* 결제 요청 검증값 */
	orderStatus VARCHAR(20) NOT NULL, /* 주문 상태 */
	totalAmount BIGINT NOT NULL, /* 총 주문 금액 */
	recipientName VARCHAR(100), /* 수령인 이름 */
	recipientPhone VARCHAR(30), /* 수령인 연락처 */
	postalCode VARCHAR(10), /* 우편번호 */
	address VARCHAR(500), /* 배송지 주소 */
	detailAddress VARCHAR(500), /* 상세 주소 */
	createdAt TIMESTAMP NOT NULL, /* 주문 일시 */
	cancelledAt TIMESTAMP, /* 취소 일시 */
	deliveryRequest VARCHAR(500) /* 배송 요청사항 */
);

COMMENT ON TABLE tblOrder IS '주문';

COMMENT ON COLUMN tblOrder.orderId IS '주문 번호';

COMMENT ON COLUMN tblOrder.memberId IS '회원 번호';

COMMENT ON COLUMN tblOrder.requestKey IS '결제 요청 식별자';

COMMENT ON COLUMN tblOrder.requestHash IS '결제 요청 검증값';

COMMENT ON COLUMN tblOrder.orderStatus IS '주문 상태';

COMMENT ON COLUMN tblOrder.totalAmount IS '총 주문 금액';

COMMENT ON COLUMN tblOrder.recipientName IS '수령인 이름';

COMMENT ON COLUMN tblOrder.recipientPhone IS '수령인 연락처';

COMMENT ON COLUMN tblOrder.postalCode IS '우편번호';

COMMENT ON COLUMN tblOrder.address IS '배송지 주소';

COMMENT ON COLUMN tblOrder.detailAddress IS '상세 주소';

COMMENT ON COLUMN tblOrder.createdAt IS '주문 일시';

COMMENT ON COLUMN tblOrder.cancelledAt IS '취소 일시';

COMMENT ON COLUMN tblOrder.deliveryRequest IS '배송 요청사항';

ALTER TABLE tblOrder
	ADD
		CONSTRAINT PK11
		PRIMARY KEY (
			orderId
		);

ALTER TABLE tblOrder
	ADD
		CONSTRAINT UQ11_1
		UNIQUE (
			memberId,
			requestKey
		);

/* 주문 상품 */
CREATE TABLE tblOrderItem (
	orderItemId BIGINT DEFAULT nextval('seqOrderItem') NOT NULL, /* 주문 상품 번호 */
	orderId BIGINT NOT NULL, /* 주문 번호 */
	productOptionId BIGINT NOT NULL, /* 상품 옵션 번호 */
	productName VARCHAR(200) NOT NULL, /* 주문 당시 상품명 */
	optionName VARCHAR(200) NOT NULL, /* 주문 당시 옵션명 */
	unitPrice BIGINT NOT NULL, /* 주문 당시 단가 */
	quantity BIGINT NOT NULL /* 주문 수량 */
);

COMMENT ON TABLE tblOrderItem IS '주문 상품';

COMMENT ON COLUMN tblOrderItem.orderItemId IS '주문 상품 번호';

COMMENT ON COLUMN tblOrderItem.orderId IS '주문 번호';

COMMENT ON COLUMN tblOrderItem.productOptionId IS '상품 옵션 번호';

COMMENT ON COLUMN tblOrderItem.productName IS '주문 당시 상품명';

COMMENT ON COLUMN tblOrderItem.optionName IS '주문 당시 옵션명';

COMMENT ON COLUMN tblOrderItem.unitPrice IS '주문 당시 단가';

COMMENT ON COLUMN tblOrderItem.quantity IS '주문 수량';

ALTER TABLE tblOrderItem
	ADD
		CONSTRAINT PK12
		PRIMARY KEY (
			orderItemId
		);

ALTER TABLE tblOrderItem
	ADD
		CONSTRAINT UQ12_1
		UNIQUE (
			orderId,
			productOptionId
		);

/* 결제 */
CREATE TABLE tblPayment (
	paymentId BIGINT DEFAULT nextval('seqPayment') NOT NULL, /* 결제 번호 */
	orderId BIGINT NOT NULL, /* 주문 번호 */
	paymentAmount BIGINT NOT NULL, /* 결제 금액 */
	paymentStatus VARCHAR(20) NOT NULL, /* 결제 상태 */
	paidAt TIMESTAMP NOT NULL, /* 결제 일시 */
	cancelledAt TIMESTAMP, /* 결제 취소 일시 */
	paymentMethod VARCHAR(20) NOT NULL /* 모의 결제 수단 */
);

COMMENT ON TABLE tblPayment IS '결제';

COMMENT ON COLUMN tblPayment.paymentId IS '결제 번호';

COMMENT ON COLUMN tblPayment.orderId IS '주문 번호';

COMMENT ON COLUMN tblPayment.paymentAmount IS '결제 금액';

COMMENT ON COLUMN tblPayment.paymentStatus IS '결제 상태';

COMMENT ON COLUMN tblPayment.paidAt IS '결제 일시';

COMMENT ON COLUMN tblPayment.cancelledAt IS '결제 취소 일시';

COMMENT ON COLUMN tblPayment.paymentMethod IS '모의 결제 수단';

ALTER TABLE tblPayment
	ADD
		CONSTRAINT PK13
		PRIMARY KEY (
			paymentId
		);

ALTER TABLE tblPayment
	ADD
		CONSTRAINT UQ13_1
		UNIQUE (
			orderId
		);

/* 리뷰 */
CREATE TABLE tblReview (
	reviewId BIGINT DEFAULT nextval('seqReview') NOT NULL, /* 리뷰 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	memberId BIGINT NOT NULL, /* 회원 번호 */
	orderItemId BIGINT NOT NULL, /* 주문 상품 번호 */
	rating INTEGER NOT NULL, /* 평점 */
	content VARCHAR(1000) NOT NULL, /* 리뷰 내용 */
	createdAt TIMESTAMP NOT NULL, /* 작성 일시 */
	updatedAt TIMESTAMP NOT NULL /* 수정 일시 */
);

COMMENT ON TABLE tblReview IS '리뷰';

COMMENT ON COLUMN tblReview.reviewId IS '리뷰 번호';

COMMENT ON COLUMN tblReview.productId IS '상품 번호';

COMMENT ON COLUMN tblReview.memberId IS '회원 번호';

COMMENT ON COLUMN tblReview.orderItemId IS '주문 상품 번호';

COMMENT ON COLUMN tblReview.rating IS '평점';

COMMENT ON COLUMN tblReview.content IS '리뷰 내용';

COMMENT ON COLUMN tblReview.createdAt IS '작성 일시';

COMMENT ON COLUMN tblReview.updatedAt IS '수정 일시';

ALTER TABLE tblReview
	ADD
		CONSTRAINT PK14
		PRIMARY KEY (
			reviewId
		);

ALTER TABLE tblReview
	ADD
		CONSTRAINT UQ14_1
		UNIQUE (
			orderItemId
		);

/* 상품별 리뷰 목록·평균 별점 조회용 (리뷰가 많아지면 상품 번호로 빨리 찾게) */
CREATE INDEX idx_review_product ON tblReview(productId);

/* 리뷰 이미지 */
CREATE TABLE tblReviewImage (
	reviewImageId BIGINT DEFAULT nextval('seqReviewImage') NOT NULL, /* 리뷰 이미지 번호 */
	reviewId BIGINT NOT NULL, /* 리뷰 번호 */
	imagePath VARCHAR(500) NOT NULL, /* 이미지 주소 */
	sortOrder INTEGER NOT NULL /* 사진 순서 */
);

COMMENT ON TABLE tblReviewImage IS '리뷰 이미지';

COMMENT ON COLUMN tblReviewImage.reviewImageId IS '리뷰 이미지 번호';

COMMENT ON COLUMN tblReviewImage.reviewId IS '리뷰 번호';

COMMENT ON COLUMN tblReviewImage.imagePath IS '이미지 주소';

COMMENT ON COLUMN tblReviewImage.sortOrder IS '사진 순서';

ALTER TABLE tblReviewImage
	ADD
		CONSTRAINT PK15
		PRIMARY KEY (
			reviewImageId
		);

ALTER TABLE tblReviewImage
	ADD
		CONSTRAINT UQ15_1
		UNIQUE (
			reviewId,
			sortOrder
		);

/* 인공지능 이용 기록 */
CREATE TABLE tblAiUsage (
	aiUsageId BIGINT DEFAULT nextval('seqAiUsage') NOT NULL, /* 인공지능 이용 기록 번호 */
	memberId BIGINT, /* 회원 번호 */
	productOptionId BIGINT, /* 상품 옵션 번호 */
	featureType VARCHAR(30) NOT NULL, /* 기능 유형 */
	modelName VARCHAR(100), /* 모델명 */
	requestStatus VARCHAR(20) NOT NULL, /* 처리 상태 */
	providerRequestId VARCHAR(255), /* 외부 요청 식별자 */
	requestedAt TIMESTAMP NOT NULL, /* 요청 일시 */
	finishedAt TIMESTAMP, /* 종료 일시 */
	inputTokens BIGINT, /* 입력 토큰 수 */
	outputTokens BIGINT, /* 출력 토큰 수 */
	estimatedCost NUMERIC(16,8), /* 예상 비용 */
	costCurrency VARCHAR(3), /* 비용 통화 */
	errorCode VARCHAR(100), /* 오류 구분 */
	requestKey VARCHAR(100) NOT NULL, /* 요청 식별값 */
	entryType VARCHAR(12) NOT NULL, /* 기록 구분 */
	attemptNo INTEGER NOT NULL, /* 호출 순번 */
	quotaCount INTEGER NOT NULL, /* 차감 횟수 */
	errorMessage VARCHAR(500) /* 오류 요약 */
);

COMMENT ON TABLE tblAiUsage IS '인공지능 이용 기록';

COMMENT ON COLUMN tblAiUsage.aiUsageId IS '인공지능 이용 기록 번호';

COMMENT ON COLUMN tblAiUsage.memberId IS '회원 번호';

COMMENT ON COLUMN tblAiUsage.productOptionId IS '상품 옵션 번호';

COMMENT ON COLUMN tblAiUsage.featureType IS '기능 유형';

COMMENT ON COLUMN tblAiUsage.modelName IS '모델명';

COMMENT ON COLUMN tblAiUsage.requestStatus IS '처리 상태';

COMMENT ON COLUMN tblAiUsage.providerRequestId IS '외부 요청 식별자';

COMMENT ON COLUMN tblAiUsage.requestedAt IS '요청 일시';

COMMENT ON COLUMN tblAiUsage.finishedAt IS '종료 일시';

COMMENT ON COLUMN tblAiUsage.inputTokens IS '입력 토큰 수';

COMMENT ON COLUMN tblAiUsage.outputTokens IS '출력 토큰 수';

COMMENT ON COLUMN tblAiUsage.estimatedCost IS '예상 비용';

COMMENT ON COLUMN tblAiUsage.costCurrency IS '비용 통화';

COMMENT ON COLUMN tblAiUsage.errorCode IS '오류 구분';

COMMENT ON COLUMN tblAiUsage.requestKey IS '요청 식별값';

COMMENT ON COLUMN tblAiUsage.entryType IS '기록 구분';

COMMENT ON COLUMN tblAiUsage.attemptNo IS '호출 순번';

COMMENT ON COLUMN tblAiUsage.quotaCount IS '차감 횟수';

COMMENT ON COLUMN tblAiUsage.errorMessage IS '오류 요약';

ALTER TABLE tblAiUsage
	ADD
		CONSTRAINT PK16
		PRIMARY KEY (
			aiUsageId
		);

ALTER TABLE tblAiUsage
	ADD
		CONSTRAINT UQ16_1
		UNIQUE (
			requestKey,
			entryType,
			attemptNo
		);

/* 벡터 동기화 */
CREATE TABLE tblVectorSync (
	vectorSyncId BIGINT DEFAULT nextval('seqVectorSync') NOT NULL, /* 벡터 동기화 번호 */
	productId BIGINT, /* 상품 번호 */
	documentKey VARCHAR(36) NOT NULL, /* 문서 고유 식별자 */
	operationType VARCHAR(20) NOT NULL, /* 작업 유형 */
	syncStatus VARCHAR(20) NOT NULL, /* 동기화 상태 */
	retryCount INTEGER NOT NULL, /* 재시도 횟수 */
	sourceVersion BIGINT NOT NULL, /* 원본 변경 버전 */
	errorMessage VARCHAR(1000), /* 오류 내역 */
	updatedAt TIMESTAMP NOT NULL, /* 변경 일시 */
	nextRetryAt TIMESTAMP, /* 다음 재처리 일시 */
	reviewId BIGINT /* 원본 리뷰 번호 */
);

COMMENT ON TABLE tblVectorSync IS '벡터 동기화';

COMMENT ON COLUMN tblVectorSync.vectorSyncId IS '벡터 동기화 번호';

COMMENT ON COLUMN tblVectorSync.productId IS '상품 번호';

COMMENT ON COLUMN tblVectorSync.documentKey IS '문서 고유 식별자';

COMMENT ON COLUMN tblVectorSync.operationType IS '작업 유형';

COMMENT ON COLUMN tblVectorSync.syncStatus IS '동기화 상태';

COMMENT ON COLUMN tblVectorSync.retryCount IS '재시도 횟수';

COMMENT ON COLUMN tblVectorSync.sourceVersion IS '원본 변경 버전';

COMMENT ON COLUMN tblVectorSync.errorMessage IS '오류 내역';

COMMENT ON COLUMN tblVectorSync.updatedAt IS '변경 일시';

COMMENT ON COLUMN tblVectorSync.nextRetryAt IS '다음 재처리 일시';

COMMENT ON COLUMN tblVectorSync.reviewId IS '원본 리뷰 번호';

ALTER TABLE tblVectorSync
	ADD
		CONSTRAINT PK17
		PRIMARY KEY (
			vectorSyncId
		);

ALTER TABLE tblVectorSync
	ADD
		CONSTRAINT UQ17_1
		UNIQUE (
			documentKey
		);

ALTER TABLE tblVectorSync
	ADD
		CONSTRAINT UQ17_2
		UNIQUE (
			productId
		);

ALTER TABLE tblVectorSync
	ADD
		CONSTRAINT UQ17_3
		UNIQUE (
			reviewId
		);

/* 상품 색상 */
CREATE TABLE tblProductColor (
	productColorId BIGINT DEFAULT nextval('seqProductColor') NOT NULL, /* 상품 색상 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	colorName VARCHAR(50) NOT NULL /* 색상명 */
);

COMMENT ON TABLE tblProductColor IS '상품 색상';

COMMENT ON COLUMN tblProductColor.productColorId IS '상품 색상 번호';

COMMENT ON COLUMN tblProductColor.productId IS '상품 번호';

COMMENT ON COLUMN tblProductColor.colorName IS '색상명';

ALTER TABLE tblProductColor
	ADD
		CONSTRAINT PK18
		PRIMARY KEY (
			productColorId
		);

ALTER TABLE tblProductColor
	ADD
		CONSTRAINT UQ18_1
		UNIQUE (
			productId,
			colorName
		);

/* 배송지 */
CREATE TABLE tblDeliveryAddress (
	deliveryAddressId BIGINT DEFAULT nextval('seqDeliveryAddress') NOT NULL, /* 배송지 번호 */
	memberId BIGINT NOT NULL, /* 회원 번호 */
	addressName VARCHAR(80) NOT NULL, /* 배송지명 */
	recipientName VARCHAR(100) NOT NULL, /* 수령인 */
	recipientPhone VARCHAR(30) NOT NULL, /* 연락처 */
	postalCode VARCHAR(10) NOT NULL, /* 우편번호 */
	address VARCHAR(500) NOT NULL, /* 주소 */
	detailAddress VARCHAR(500), /* 상세 주소 */
	isDefault CHAR(1) NOT NULL /* 기본 여부 */
);

COMMENT ON TABLE tblDeliveryAddress IS '배송지';

COMMENT ON COLUMN tblDeliveryAddress.deliveryAddressId IS '배송지 번호';

COMMENT ON COLUMN tblDeliveryAddress.memberId IS '회원 번호';

COMMENT ON COLUMN tblDeliveryAddress.addressName IS '배송지명';

COMMENT ON COLUMN tblDeliveryAddress.recipientName IS '수령인';

COMMENT ON COLUMN tblDeliveryAddress.recipientPhone IS '연락처';

COMMENT ON COLUMN tblDeliveryAddress.postalCode IS '우편번호';

COMMENT ON COLUMN tblDeliveryAddress.address IS '주소';

COMMENT ON COLUMN tblDeliveryAddress.detailAddress IS '상세 주소';

COMMENT ON COLUMN tblDeliveryAddress.isDefault IS '기본 여부';

ALTER TABLE tblDeliveryAddress
	ADD
		CONSTRAINT PK19
		PRIMARY KEY (
			deliveryAddressId
		);

/* 회원 상태 변경 이력 */
CREATE TABLE tblMemberStatusHistory (
	memberStatusHistoryId BIGINT DEFAULT nextval('seqMemberStatusHistory') NOT NULL, /* 회원 상태 변경 이력 번호 */
	memberId BIGINT NOT NULL, /* 회원 번호 */
	adminId BIGINT NOT NULL, /* 관리자 번호 */
	beforeStatus VARCHAR(20) NOT NULL, /* 이전 상태 */
	afterStatus VARCHAR(20) NOT NULL, /* 변경 상태 */
	reason VARCHAR(500), /* 변경 사유 */
	changedAt TIMESTAMP NOT NULL /* 변경 일시 */
);

COMMENT ON TABLE tblMemberStatusHistory IS '회원 상태 변경 이력';

COMMENT ON COLUMN tblMemberStatusHistory.memberStatusHistoryId IS '회원 상태 변경 이력 번호';

COMMENT ON COLUMN tblMemberStatusHistory.memberId IS '회원 번호';

COMMENT ON COLUMN tblMemberStatusHistory.adminId IS '관리자 번호';

COMMENT ON COLUMN tblMemberStatusHistory.beforeStatus IS '이전 상태';

COMMENT ON COLUMN tblMemberStatusHistory.afterStatus IS '변경 상태';

COMMENT ON COLUMN tblMemberStatusHistory.reason IS '변경 사유';

COMMENT ON COLUMN tblMemberStatusHistory.changedAt IS '변경 일시';

ALTER TABLE tblMemberStatusHistory
	ADD
		CONSTRAINT PK20
		PRIMARY KEY (
			memberStatusHistoryId
		);

/* 태그 분류 */
CREATE TABLE tblTagGroup (
	tagGroupId BIGINT DEFAULT nextval('seqTagGroup') NOT NULL, /* 태그 분류 번호 */
	categoryId BIGINT NOT NULL, /* 카테고리 번호 */
	groupName VARCHAR(100) NOT NULL /* 분류명 */
);

COMMENT ON TABLE tblTagGroup IS '태그 분류';

COMMENT ON COLUMN tblTagGroup.tagGroupId IS '태그 분류 번호';

COMMENT ON COLUMN tblTagGroup.categoryId IS '카테고리 번호';

COMMENT ON COLUMN tblTagGroup.groupName IS '분류명';

ALTER TABLE tblTagGroup
	ADD
		CONSTRAINT PK21
		PRIMARY KEY (
			tagGroupId
		);

ALTER TABLE tblTagGroup
	ADD
		CONSTRAINT UQ21_1
		UNIQUE (
			groupName
		);

/* 카테고리 태그 분류 */
CREATE TABLE tblCategoryTagGroup (
	categoryTagGroupId BIGINT DEFAULT nextval('seqCategoryTagGroup') NOT NULL, /* 카테고리 태그 분류 번호 */
	categoryId BIGINT NOT NULL, /* 카테고리 번호 */
	tagGroupId BIGINT NOT NULL, /* 태그 분류 번호 */
	isRequired CHAR(1) NOT NULL /* 필수 여부 */
);

COMMENT ON TABLE tblCategoryTagGroup IS '카테고리 태그 분류';

COMMENT ON COLUMN tblCategoryTagGroup.categoryTagGroupId IS '카테고리 태그 분류 번호';

COMMENT ON COLUMN tblCategoryTagGroup.categoryId IS '카테고리 번호';

COMMENT ON COLUMN tblCategoryTagGroup.tagGroupId IS '태그 분류 번호';

COMMENT ON COLUMN tblCategoryTagGroup.isRequired IS '필수 여부';

ALTER TABLE tblCategoryTagGroup
	ADD
		CONSTRAINT PK22
		PRIMARY KEY (
			categoryTagGroupId
		);

ALTER TABLE tblCategoryTagGroup
	ADD
		CONSTRAINT UQ22_1
		UNIQUE (
			categoryId,
			tagGroupId
		);

/* 태그 */
CREATE TABLE tblTag (
	tagId BIGINT DEFAULT nextval('seqTag') NOT NULL, /* 태그 번호 */
	tagGroupId BIGINT NOT NULL, /* 태그 분류 번호 */
	tagName VARCHAR(100) NOT NULL, /* 태그명 */
	enabled CHAR(1) NOT NULL /* 사용 여부 */
);

COMMENT ON TABLE tblTag IS '태그';

COMMENT ON COLUMN tblTag.tagId IS '태그 번호';

COMMENT ON COLUMN tblTag.tagGroupId IS '태그 분류 번호';

COMMENT ON COLUMN tblTag.tagName IS '태그명';

COMMENT ON COLUMN tblTag.enabled IS '사용 여부';

ALTER TABLE tblTag
	ADD
		CONSTRAINT PK23
		PRIMARY KEY (
			tagId
		);

ALTER TABLE tblTag
	ADD
		CONSTRAINT UQ23_1
		UNIQUE (
			tagGroupId,
			tagName
		);

/* 상품 태그 */
CREATE TABLE tblProductTag (
	productTagId BIGINT DEFAULT nextval('seqProductTag') NOT NULL, /* 상품 태그 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	tagId BIGINT NOT NULL /* 태그 번호 */
);

COMMENT ON TABLE tblProductTag IS '상품 태그';

COMMENT ON COLUMN tblProductTag.productTagId IS '상품 태그 번호';

COMMENT ON COLUMN tblProductTag.productId IS '상품 번호';

COMMENT ON COLUMN tblProductTag.tagId IS '태그 번호';

ALTER TABLE tblProductTag
	ADD
		CONSTRAINT PK24
		PRIMARY KEY (
			productTagId
		);

ALTER TABLE tblProductTag
	ADD
		CONSTRAINT UQ24_1
		UNIQUE (
			productId,
			tagId
		);

/* 주문 상태 변경 이력 */
CREATE TABLE tblOrderStatusHistory (
	orderStatusHistoryId BIGINT DEFAULT nextval('seqOrderStatusHistory') NOT NULL, /* 주문 상태 변경 이력 번호 */
	orderId BIGINT NOT NULL, /* 주문 번호 */
	actorId BIGINT, /* 처리 회원 번호 */
	actorRole VARCHAR(20) NOT NULL, /* 처리자 구분 */
	beforeStatus VARCHAR(20), /* 이전 상태 */
	afterStatus VARCHAR(20) NOT NULL, /* 변경 상태 */
	cancelReason VARCHAR(100), /* 취소 사유 */
	reasonDetail VARCHAR(500), /* 기타 사유 */
	changedAt TIMESTAMP NOT NULL /* 변경 일시 */
);

COMMENT ON TABLE tblOrderStatusHistory IS '주문 상태 변경 이력';

COMMENT ON COLUMN tblOrderStatusHistory.orderStatusHistoryId IS '주문 상태 변경 이력 번호';

COMMENT ON COLUMN tblOrderStatusHistory.orderId IS '주문 번호';

COMMENT ON COLUMN tblOrderStatusHistory.actorId IS '처리 회원 번호';

COMMENT ON COLUMN tblOrderStatusHistory.actorRole IS '처리자 구분';

COMMENT ON COLUMN tblOrderStatusHistory.beforeStatus IS '이전 상태';

COMMENT ON COLUMN tblOrderStatusHistory.afterStatus IS '변경 상태';

COMMENT ON COLUMN tblOrderStatusHistory.cancelReason IS '취소 사유';

COMMENT ON COLUMN tblOrderStatusHistory.reasonDetail IS '기타 사유';

COMMENT ON COLUMN tblOrderStatusHistory.changedAt IS '변경 일시';

ALTER TABLE tblOrderStatusHistory
	ADD
		CONSTRAINT PK25
		PRIMARY KEY (
			orderStatusHistoryId
		);

/* 인공지능 운영 정책 */
CREATE TABLE tblAiPolicy (
	aiPolicyId BIGINT DEFAULT nextval('seqAiPolicy') NOT NULL, /* 인공지능 운영 정책 번호 */
	adminId BIGINT, /* 변경 관리자 번호 */
	policyCode VARCHAR(50) NOT NULL, /* 정책 코드 */
	policyValue NUMERIC(20,8) NOT NULL, /* 설정값 */
	unitName VARCHAR(20) NOT NULL, /* 단위 */
	updatedAt TIMESTAMP NOT NULL /* 수정 일시 */
);

COMMENT ON TABLE tblAiPolicy IS '인공지능 운영 정책';

COMMENT ON COLUMN tblAiPolicy.aiPolicyId IS '인공지능 운영 정책 번호';

COMMENT ON COLUMN tblAiPolicy.adminId IS '변경 관리자 번호';

COMMENT ON COLUMN tblAiPolicy.policyCode IS '정책 코드';

COMMENT ON COLUMN tblAiPolicy.policyValue IS '설정값';

COMMENT ON COLUMN tblAiPolicy.unitName IS '단위';

COMMENT ON COLUMN tblAiPolicy.updatedAt IS '수정 일시';

ALTER TABLE tblAiPolicy
	ADD
		CONSTRAINT PK26
		PRIMARY KEY (
			aiPolicyId
		);

ALTER TABLE tblAiPolicy
	ADD
		CONSTRAINT UQ26_1
		UNIQUE (
			policyCode
		);

/* 소재 유형 */
CREATE TABLE tblMaterial (
	materialId BIGINT DEFAULT nextval('seqMaterial') NOT NULL, /* 소재 유형 번호 */
	categoryId BIGINT NOT NULL, /* 카테고리 번호 */
	materialName VARCHAR(100) NOT NULL /* 소재명 */
);

COMMENT ON TABLE tblMaterial IS '소재 유형';

COMMENT ON COLUMN tblMaterial.materialId IS '소재 유형 번호';

COMMENT ON COLUMN tblMaterial.categoryId IS '카테고리 번호';

COMMENT ON COLUMN tblMaterial.materialName IS '소재명';

ALTER TABLE tblMaterial
	ADD
		CONSTRAINT PK_tblMaterial
		PRIMARY KEY (
			materialId
		);

ALTER TABLE tblMaterial
	ADD
		CONSTRAINT UK_tblMaterial
		UNIQUE (
			materialName
		);

/* 상품 소재 */
CREATE TABLE tblProductMaterial (
	productMaterialId BIGINT DEFAULT nextval('seqProductMaterial') NOT NULL, /* 상품 소재 번호 */
	materialId BIGINT NOT NULL, /* 소재 유형 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	materialRatio NUMERIC(5,2) /* 혼용률(%) */
);

COMMENT ON TABLE tblProductMaterial IS '상품 소재';

COMMENT ON COLUMN tblProductMaterial.productMaterialId IS '상품 소재 번호';

COMMENT ON COLUMN tblProductMaterial.materialId IS '소재 유형 번호';

COMMENT ON COLUMN tblProductMaterial.productId IS '상품 번호';

COMMENT ON COLUMN tblProductMaterial.materialRatio IS '혼용률(%)';

ALTER TABLE tblProductMaterial
	ADD
		CONSTRAINT PK_tblProductMaterial
		PRIMARY KEY (
			productMaterialId
		);

ALTER TABLE tblProductMaterial
	ADD
		CONSTRAINT UK_tblProductMaterial
		UNIQUE (
			materialId,
			productId
		);

/* 실측 */
CREATE TABLE tblMeasure (
	measureId BIGINT DEFAULT nextval('seqMeasure') NOT NULL, /* 실측 번호 */
	productId BIGINT NOT NULL, /* 상품 번호 */
	sizeId BIGINT NOT NULL, /* 사이즈 번호 */
	measureCode VARCHAR(20) NOT NULL, /* 실측명 */
	measureValue NUMERIC(5,1) NOT NULL /* 실측값 */
);

COMMENT ON TABLE tblMeasure IS '실측';

COMMENT ON COLUMN tblMeasure.measureId IS '실측 번호';

COMMENT ON COLUMN tblMeasure.productId IS '상품 번호';

COMMENT ON COLUMN tblMeasure.sizeId IS '사이즈 번호';

COMMENT ON COLUMN tblMeasure.measureCode IS '실측명';

COMMENT ON COLUMN tblMeasure.measureValue IS '실측값';

ALTER TABLE tblMeasure
	ADD
		CONSTRAINT PK_tblMeasure
		PRIMARY KEY (
			measureId
		);

ALTER TABLE tblMeasure
	ADD
		CONSTRAINT UK_tblMeasure
		UNIQUE (
			productId,
			sizeId,
			measureCode
		);

/* 사이즈 */
CREATE TABLE tblSize (
	sizeId BIGINT DEFAULT nextval('seqSize') NOT NULL, /* 사이즈 번호 */
	sizeName VARCHAR(50) NOT NULL /* 사이즈 명 */
);

COMMENT ON TABLE tblSize IS '사이즈';

COMMENT ON COLUMN tblSize.sizeId IS '사이즈 번호';

COMMENT ON COLUMN tblSize.sizeName IS '사이즈 명';

ALTER TABLE tblSize
	ADD
		CONSTRAINT PK_tblSize
		PRIMARY KEY (
			sizeId
		);

ALTER TABLE tblSize
	ADD
		CONSTRAINT UK_tblSize
		UNIQUE (
			sizeName
		);

ALTER TABLE tblMemberOauth
	ADD
		CONSTRAINT FK01
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblCategory
	ADD
		CONSTRAINT FK02
		FOREIGN KEY (
			parentCategoryId
		)
		REFERENCES tblCategory (
			categoryId
		);

ALTER TABLE tblProduct
	ADD
		CONSTRAINT FK03
		FOREIGN KEY (
			categoryId
		)
		REFERENCES tblCategory (
			categoryId
		);

ALTER TABLE tblProduct
	ADD
		CONSTRAINT FK04
		FOREIGN KEY (
			brandId
		)
		REFERENCES tblBrand (
			brandId
		);

ALTER TABLE tblProductOption
	ADD
		CONSTRAINT FK05
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblProductOption
	ADD
		CONSTRAINT FK06
		FOREIGN KEY (
			productColorId
		)
		REFERENCES tblProductColor (
			productColorId
		);

ALTER TABLE tblProductOption
	ADD
		CONSTRAINT FK_tblSize_TO_tblProductOption
		FOREIGN KEY (
			sizeId
		)
		REFERENCES tblSize (
			sizeId
		);

ALTER TABLE tblFurnitureSpec
	ADD
		CONSTRAINT FK07
		FOREIGN KEY (
			productOptionId
		)
		REFERENCES tblProductOption (
			productOptionId
		);

ALTER TABLE tblProductImage
	ADD
		CONSTRAINT FK08
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblProductImage
	ADD
		CONSTRAINT FK09
		FOREIGN KEY (
			productOptionId
		)
		REFERENCES tblProductOption (
			productOptionId
		);

ALTER TABLE tblProductImage
	ADD
		CONSTRAINT FK10
		FOREIGN KEY (
			productColorId
		)
		REFERENCES tblProductColor (
			productColorId
		);

ALTER TABLE tblWishlist
	ADD
		CONSTRAINT FK11
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblWishlist
	ADD
		CONSTRAINT FK12
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblCartItem
	ADD
		CONSTRAINT FK13
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblCartItem
	ADD
		CONSTRAINT FK14
		FOREIGN KEY (
			productOptionId
		)
		REFERENCES tblProductOption (
			productOptionId
		);

ALTER TABLE tblOrder
	ADD
		CONSTRAINT FK15
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblOrderItem
	ADD
		CONSTRAINT FK16
		FOREIGN KEY (
			orderId
		)
		REFERENCES tblOrder (
			orderId
		);

ALTER TABLE tblOrderItem
	ADD
		CONSTRAINT FK17
		FOREIGN KEY (
			productOptionId
		)
		REFERENCES tblProductOption (
			productOptionId
		);

ALTER TABLE tblPayment
	ADD
		CONSTRAINT FK18
		FOREIGN KEY (
			orderId
		)
		REFERENCES tblOrder (
			orderId
		);

ALTER TABLE tblReview
	ADD
		CONSTRAINT FK19
		FOREIGN KEY (
			orderItemId
		)
		REFERENCES tblOrderItem (
			orderItemId
		);

ALTER TABLE tblReview
	ADD
		CONSTRAINT FK_tblProduct_TO_tblReview
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblReview
	ADD
		CONSTRAINT FK_tblMember_TO_tblReview
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblReviewImage
	ADD
		CONSTRAINT FK20
		FOREIGN KEY (
			reviewId
		)
		REFERENCES tblReview (
			reviewId
		);

ALTER TABLE tblAiUsage
	ADD
		CONSTRAINT FK21
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblAiUsage
	ADD
		CONSTRAINT FK22
		FOREIGN KEY (
			productOptionId
		)
		REFERENCES tblProductOption (
			productOptionId
		);

ALTER TABLE tblVectorSync
	ADD
		CONSTRAINT FK23
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblVectorSync
	ADD
		CONSTRAINT FK_tblReview_TO_tblVectorSync
		FOREIGN KEY (
			reviewId
		)
		REFERENCES tblReview (
			reviewId
		);

ALTER TABLE tblProductColor
	ADD
		CONSTRAINT FK24
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblDeliveryAddress
	ADD
		CONSTRAINT FK25
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblMemberStatusHistory
	ADD
		CONSTRAINT FK26
		FOREIGN KEY (
			memberId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblMemberStatusHistory
	ADD
		CONSTRAINT FK27
		FOREIGN KEY (
			adminId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblTagGroup
	ADD
		CONSTRAINT FK_tblCategory_TO_tblTagGroup
		FOREIGN KEY (
			categoryId
		)
		REFERENCES tblCategory (
			categoryId
		);

ALTER TABLE tblCategoryTagGroup
	ADD
		CONSTRAINT FK28
		FOREIGN KEY (
			categoryId
		)
		REFERENCES tblCategory (
			categoryId
		);

ALTER TABLE tblCategoryTagGroup
	ADD
		CONSTRAINT FK29
		FOREIGN KEY (
			tagGroupId
		)
		REFERENCES tblTagGroup (
			tagGroupId
		);

ALTER TABLE tblTag
	ADD
		CONSTRAINT FK30
		FOREIGN KEY (
			tagGroupId
		)
		REFERENCES tblTagGroup (
			tagGroupId
		);

ALTER TABLE tblProductTag
	ADD
		CONSTRAINT FK31
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblProductTag
	ADD
		CONSTRAINT FK32
		FOREIGN KEY (
			tagId
		)
		REFERENCES tblTag (
			tagId
		);

ALTER TABLE tblOrderStatusHistory
	ADD
		CONSTRAINT FK33
		FOREIGN KEY (
			orderId
		)
		REFERENCES tblOrder (
			orderId
		);

ALTER TABLE tblOrderStatusHistory
	ADD
		CONSTRAINT FK34
		FOREIGN KEY (
			actorId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblAiPolicy
	ADD
		CONSTRAINT FK35
		FOREIGN KEY (
			adminId
		)
		REFERENCES tblMember (
			memberId
		);

ALTER TABLE tblMaterial
	ADD
		CONSTRAINT FK_tblCategory_TO_tblMaterial
		FOREIGN KEY (
			categoryId
		)
		REFERENCES tblCategory (
			categoryId
		);

ALTER TABLE tblProductMaterial
	ADD
		CONSTRAINT FK_tblMaterial_TO_tblProductMaterial
		FOREIGN KEY (
			materialId
		)
		REFERENCES tblMaterial (
			materialId
		);

ALTER TABLE tblProductMaterial
	ADD
		CONSTRAINT FK_tblProduct_TO_tblProductMaterial
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

ALTER TABLE tblMeasure
	ADD
		CONSTRAINT FK_tblSize_TO_tblMeasure
		FOREIGN KEY (
			sizeId
		)
		REFERENCES tblSize (
			sizeId
		);

ALTER TABLE tblMeasure
	ADD
		CONSTRAINT FK_tblProduct_TO_tblMeasure
		FOREIGN KEY (
			productId
		)
		REFERENCES tblProduct (
			productId
		);

/* 벡터 저장소 (Spring AI PgVectorStore 기본 구조, initialize-schema: false이므로 여기서 생성) */
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS vector_store (
	id UUID DEFAULT gen_random_uuid() PRIMARY KEY, /* 문서 ID */
	content TEXT, /* 임베딩한 원문 */
	metadata JSON, /* productId·reviewId 등 메타데이터 */
	embedding VECTOR(1536) /* text-embedding-3-small 차원 */
);

CREATE INDEX IF NOT EXISTS idx_vector_store_embedding
	ON vector_store USING HNSW (embedding vector_cosine_ops);

COMMENT ON TABLE vector_store IS 'AI 검색용 벡터 (Spring AI)';
