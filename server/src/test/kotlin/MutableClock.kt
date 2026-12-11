package dev.jovanni0.sanctum.server

import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.ZoneId
import java.time.ZoneOffset



/**
 *  A clock that stands still until a test moves it forward.
 */
class MutableClock(private var now: Instant) : Clock()
{
    override fun instant(): Instant = now

    override fun getZone(): ZoneId = ZoneOffset.UTC

    override fun withZone(zone: ZoneId): Clock = this


    /**
     *  Moves the clock forward.
     */
    fun advance(duration: Duration)
    {
        now = now.plus(duration)
    }
}
