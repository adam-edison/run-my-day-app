UPDATE `calendar_read` SET `read` = json_set(`read`, '$.blocksCalendarReads', json('[]'));
