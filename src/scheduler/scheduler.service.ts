import {
  POSTS_PER_WEEK
} from "../config/constants";

import {
  ScheduledPost
} from "../types/schedule";

export class SchedulerService {
  private days =
    7;

  private minLeadMinutes =
    90;

  private getDailyCounts(
    totalPosts: number
  ) {
    const counts:
      number[] =
      [];

    const base =
      Math.floor(
        totalPosts /
          this.days
      );

    const extra =
      totalPosts %
        this.days;

    for (
      let i = 0;
      i < this.days;
      i++
    ) {
      counts.push(
        base +
          (
            i < extra
              ? 1
              : 0
          )
      );
    }

    return counts;
  }

  private makeDate(
    base: Date,
    dayOffset: number,
    hour: number,
    minute: number
  ) {
    const date =
      new Date(
        base
      );

    date.setDate(
      base.getDate() +
        dayOffset
    );

    date.setHours(
      hour,
      minute,
      0,
      0
    );

    return date;
  }

  private roundUpTime(
    date: Date,
    intervalMinutes: number
  ) {
    const rounded =
      new Date(
        date
      );

    const interval =
      intervalMinutes *
      60 *
      1000;

    rounded.setTime(
      Math.ceil(
        rounded.getTime() /
          interval
      ) *
        interval
    );

    rounded.setSeconds(
      0,
      0
    );

    return rounded;
  }

  private getFixedSlots(
    count: number
  ) {
    const slots: {
      [key: number]:
        number[][];
    } = {
      1: [
        [
          12,
          0
        ]
      ],

      2: [
        [
          10,
          0
        ],
        [
          18,
          0
        ]
      ],

      3: [
        [
          9,
          0
        ],
        [
          14,
          0
        ],
        [
          19,
          0
        ]
      ],

      4: [
        [
          8,
          30
        ],
        [
          12,
          30
        ],
        [
          16,
          30
        ],
        [
          20,
          30
        ]
      ]
    };

    return slots[
      count
    ];
  }

  private getDynamicSlots(
    count: number,
    startHour: number,
    startMinute: number,
    endHour: number,
    endMinute: number
  ) {
    const slots:
      number[][] =
      [];

    if (
      count <= 0
    ) {
      return slots;
    }

    const startMinutes =
      startHour * 60 +
      startMinute;

    const endMinutes =
      endHour * 60 +
      endMinute;

    if (
      count === 1
    ) {
      slots.push([
        startHour,
        startMinute
      ]);

      return slots;
    }

    let range =
      endMinutes -
      startMinutes;

    if (
      range <= 0
    ) {
      range =
        count *
        90;
    }

    const gap =
      Math.floor(
        range /
          (
            count - 1
          )
      );

    for (
      let i = 0;
      i < count;
      i++
    ) {
      const total =
        startMinutes +
        gap * i;

      const hour =
        Math.floor(
          total / 60
        );

      const minute =
        total % 60;

      slots.push([
        hour,
        minute
      ]);
    }

    return slots;
  }

  private addUniqueDate(
    dates: Date[],
    date: Date
  ) {
    const exists =
      dates.some(
        item =>
          item.getTime() ===
          date.getTime()
      );

    if (
      !exists
    ) {
      dates.push(
        date
      );
    }
  }

  private getTodayDates(
    count: number,
    now: Date
  ) {
    const dates:
      Date[] =
      [];

    if (
      count <= 0
    ) {
      return dates;
    }

    const minimum =
      this.roundUpTime(
        new Date(
          now.getTime() +
            this.minLeadMinutes *
              60 *
              1000
        ),
        30
      );

    const fixed =
      this.getFixedSlots(
        count
      ) ||
      this.getDynamicSlots(
        count,
        8,
        0,
        21,
        0
      );

    for (
      const slot of fixed
    ) {
      const date =
        this.makeDate(
          now,
          0,
          slot[0],
          slot[1]
        );

      if (
        date.getTime() >
        minimum.getTime()
      ) {
        this.addUniqueDate(
          dates,
          date
        );
      }
    }

    let fallback =
      new Date(
        minimum
      );

    while (
      dates.length < count
    ) {
      this.addUniqueDate(
        dates,
        new Date(
          fallback
        )
      );

      fallback =
        new Date(
          fallback.getTime() +
            2 *
              60 *
              60 *
              1000
        );
    }

    dates.sort(
      (
        a,
        b
      ) =>
        a.getTime() -
        b.getTime()
    );

    return dates.slice(
      0,
      count
    );
  }

  private getFutureDayDates(
    count: number,
    dayOffset: number,
    now: Date
  ) {
    const dates:
      Date[] =
      [];

    if (
      count <= 0
    ) {
      return dates;
    }

    const slots =
      this.getFixedSlots(
        count
      ) ||
      this.getDynamicSlots(
        count,
        8,
        0,
        21,
        0
      );

    for (
      const slot of slots
    ) {
      dates.push(
        this.makeDate(
          now,
          dayOffset,
          slot[0],
          slot[1]
        )
      );
    }

    return dates;
  }

  private getDisplayDate(
    date: Date
  ) {
    return date
      .toLocaleString(
        "en-US",
        {
          weekday:
            "long",

          year:
            "numeric",

          month:
            "long",

          day:
            "numeric",

          hour:
            "numeric",

          minute:
            "2-digit"
        }
      );
  }

  generateSchedule():
    ScheduledPost[] {

    const dates:
      ScheduledPost[] =
      [];

    const now =
      new Date();

    const dailyCounts =
      this.getDailyCounts(
        POSTS_PER_WEEK
      );

    for (
      let day = 0;
      day < this.days;
      day++
    ) {
      const count =
        dailyCounts[
          day
        ];

      const dayDates =
        day === 0
          ? this.getTodayDates(
              count,
              now
            )
          : this.getFutureDayDates(
              count,
              day,
              now
            );

      for (
        const date of dayDates
      ) {
        dates.push({
          timestamp:
            date.getTime(),

          displayDate:
            this.getDisplayDate(
              date
            )
        });
      }
    }

    return dates.slice(
      0,
      POSTS_PER_WEEK
    );
  }
}