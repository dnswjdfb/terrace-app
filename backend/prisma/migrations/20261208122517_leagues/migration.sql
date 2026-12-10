-- 리그 테이블 추가, 클럽에 리그·배너 사진 컬럼 추가, 상품 사진에 출처 컬럼 추가
-- 이미 있던 클럽(프리미어리그 20팀)은 프리미어리그에 연결한다.

-- CreateTable
CREATE TABLE `leagues` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(50) NOT NULL,
    `name` VARCHAR(50) NOT NULL,
    `nameKo` VARCHAR(50) NOT NULL,
    `country` VARCHAR(50) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `photoUrl` VARCHAR(500) NULL,
    `photoAlt` VARCHAR(200) NULL,
    `photoCredit` VARCHAR(300) NULL,
    `photoLicense` VARCHAR(100) NULL,
    `photoSource` VARCHAR(500) NULL,

    UNIQUE INDEX `leagues_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `leagues` (`id`, `slug`, `name`, `nameKo`, `country`, `sortOrder`)
VALUES ('league_premier_league', 'premier-league', 'Premier League', '프리미어리그', 'England', 0);

-- AlterTable
ALTER TABLE `clubs` ADD COLUMN `leagueId` VARCHAR(191) NOT NULL DEFAULT 'league_premier_league',
    ADD COLUMN `photoAlt` VARCHAR(200) NULL,
    ADD COLUMN `photoCredit` VARCHAR(300) NULL,
    ADD COLUMN `photoLicense` VARCHAR(100) NULL,
    ADD COLUMN `photoSource` VARCHAR(500) NULL,
    ADD COLUMN `photoUrl` VARCHAR(500) NULL,
    ADD COLUMN `symbol` VARCHAR(100) NULL;

ALTER TABLE `clubs` ALTER COLUMN `leagueId` DROP DEFAULT;

-- AlterTable
ALTER TABLE `product_images` ADD COLUMN `credit` VARCHAR(300) NULL;

-- CreateIndex
CREATE INDEX `clubs_leagueId_idx` ON `clubs`(`leagueId`);

-- AddForeignKey
ALTER TABLE `clubs` ADD CONSTRAINT `clubs_leagueId_fkey` FOREIGN KEY (`leagueId`) REFERENCES `leagues`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
