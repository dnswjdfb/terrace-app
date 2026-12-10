-- CreateTable
CREATE TABLE `players` (
    `id` VARCHAR(191) NOT NULL,
    `clubId` VARCHAR(191) NOT NULL,
    `number` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `printName` VARCHAR(12) NOT NULL,
    `position` ENUM('GK', 'DF', 'MF', 'FW') NOT NULL,
    `captain` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `players_clubId_number_key`(`clubId`, `number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `players` ADD CONSTRAINT `players_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
