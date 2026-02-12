'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Area, AreaChart,
  PieChart, Pie, Cell,
} from 'recharts';
import { fetchAnalytics } from '../lib/api';
import { formatCurrency, cn } from '../lib/utils';
import StatsCard from './StatsCard';

const NEON_COLORS = ['#00f0ff', '#39ff14', '#ff9f1c', '#ff3366', '#a855f7', '#2a9d4a'];
const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS_LABELS = Array.from({ length: 16 }, (_, i) => `${i + 6}:00`);

function ChartCard({ title, children, className }) {
  return (
    <div className={cn('glass-card p-5', className)}>
      <h3 className="font-heading text-body font-semibold text-text-primary mb-4">{title}</h3>
      {children}
    </div>
  );
}

function CustomTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card border border-neon-cyan/30 p-3 text-caption">
      <p className="text-text-secondary mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color || '#00f0ff' }} className="font-mono">
          {entry.name}: {formatter ? formatter(entry.value) : entry.value}
        </p>
      ))}
    </div>
  );
}

export default function AdminAnalytics() {
  const [bookingsChart, setBookingsChart] = useState([]);
  const [revenueChart, setRevenueChart] = useState([]);
  const [popularSpaces, setPopularSpaces] = useState([]);
  const [peakHours, setPeakHours] = useState([]);
  const [floorComparison, setFloorComparison] = useState([]);
  const [spaceTypeBreakdown, setSpaceTypeBreakdown] = useState([]);
  const [occupancyRate, setOccupancyRate] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [
        bookingsRes,
        revenueRes,
        popularRes,
        peakRes,
        floorRes,
        typeRes,
        overviewRes,
      ] = await Promise.all([
        fetchAnalytics('bookings-chart'),
        fetchAnalytics('revenue-chart'),
        fetchAnalytics('popular-spaces'),
        fetchAnalytics('peak-hours'),
        fetchAnalytics('floor-comparison'),
        fetchAnalytics('space-type-breakdown'),
        fetchAnalytics('overview'),
      ]);

      setBookingsChart(
        (bookingsRes?.data || []).map((d) => ({
          date: new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
          count: d.count,
        }))
      );

      setRevenueChart(
        (revenueRes?.data || []).map((d) => ({
          date: new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
          revenue: parseFloat(d.revenue) || 0,
        }))
      );

      setPopularSpaces(
        (popularRes?.data || []).map((d) => ({
          name: d.spaceName?.length > 20 ? d.spaceName.substring(0, 20) + '...' : d.spaceName,
          bookings: d.bookingCount,
        }))
      );

      setPeakHours(peakRes?.data || []);
      setFloorComparison(floorRes?.data || []);

      setSpaceTypeBreakdown(
        (typeRes?.data || []).map((d) => ({
          name: d.spaceType,
          value: d.count,
          percentage: d.percentage,
        }))
      );

      setOccupancyRate(overviewRes?.data?.occupancyRate || 0);
      setLastUpdated(new Date());
    } catch {
      // Analytics load failed
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefresh = () => {
    setLoading(true);
    loadAll();
  };

  // Build peak hours heatmap data
  const heatmapData = [];
  for (let day = 0; day < 7; day++) {
    for (let hour = 6; hour < 22; hour++) {
      const entry = peakHours.find((p) => p.dayOfWeek === day && p.hour === hour);
      heatmapData.push({
        day,
        hour,
        count: entry?.count || 0,
      });
    }
  }
  const maxHeatCount = Math.max(...heatmapData.map((d) => d.count), 1);

  // Occupancy donut data
  const occupancyDonut = [
    { name: 'Occupied', value: occupancyRate },
    { name: 'Available', value: 100 - occupancyRate },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 animate-fade-in">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="glass-card p-5">
            <div className="shimmer h-6 w-32 rounded mb-4" />
            <div className="shimmer h-48 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Refresh bar */}
      <div className="flex items-center justify-between">
        <p className="text-text-tertiary text-caption">
          {lastUpdated && `Last updated: ${lastUpdated.toLocaleTimeString()}`}
        </p>
        <button onClick={handleRefresh} className="btn-secondary text-body-sm py-1.5">
          Refresh Data
        </button>
      </div>

      {/* Row 1: Occupancy + Bookings bar + Revenue line */}
      <div className="grid grid-cols-3 gap-4">
        {/* Occupancy Gauge */}
        <ChartCard title="Occupancy Rate">
          <div className="relative flex items-center justify-center" style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={occupancyDonut}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  startAngle={90}
                  endAngle={-270}
                  dataKey="value"
                  animationBegin={0}
                  animationDuration={600}
                >
                  <Cell fill="#00f0ff" />
                  <Cell fill="#2a2a3a" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <p className="font-mono text-display text-neon-cyan">{occupancyRate.toFixed(1)}%</p>
                <p className="text-text-tertiary text-caption">occupied</p>
              </div>
            </div>
          </div>
        </ChartCard>

        {/* Bookings Bar Chart */}
        <ChartCard title="Bookings (Last 7 Days)">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={bookingsChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
              <XAxis dataKey="date" tick={{ fill: '#a0a0b0', fontSize: 11 }} />
              <YAxis tick={{ fill: '#a0a0b0', fontSize: 11 }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="#00f0ff" radius={[4, 4, 0, 0]} animationDuration={600} name="Bookings" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Revenue Line Chart */}
        <ChartCard title="Revenue (Last 7 Days)">
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={revenueChart}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00f0ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
              <XAxis dataKey="date" tick={{ fill: '#a0a0b0', fontSize: 11 }} />
              <YAxis tick={{ fill: '#a0a0b0', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
              <Tooltip content={<CustomTooltip formatter={(v) => formatCurrency(v)} />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#00f0ff"
                fill="url(#revenueGradient)"
                strokeWidth={2}
                animationDuration={600}
                name="Revenue"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 2: Popular Spaces + Space Type Breakdown */}
      <div className="grid grid-cols-2 gap-4">
        {/* Popular Spaces */}
        <ChartCard title="Popular Spaces (Top 10)">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={popularSpaces} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
              <XAxis type="number" tick={{ fill: '#a0a0b0', fontSize: 11 }} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: '#a0a0b0', fontSize: 10 }}
                width={130}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="bookings" fill="#00f0ff" radius={[0, 4, 4, 0]} animationDuration={600} name="Bookings" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Space Type Breakdown */}
        <ChartCard title="Space Type Breakdown">
          <div className="flex items-center gap-4">
            <div style={{ width: 200, height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spaceTypeBreakdown}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    animationBegin={0}
                    animationDuration={600}
                    label={false}
                  >
                    {spaceTypeBreakdown.map((_, i) => (
                      <Cell key={i} fill={NEON_COLORS[i % NEON_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {spaceTypeBreakdown.map((item, i) => (
                <div key={item.name} className="flex items-center gap-2 text-body-sm">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: NEON_COLORS[i % NEON_COLORS.length] }}
                  />
                  <span className="text-text-secondary flex-1">{item.name}</span>
                  <span className="font-mono text-text-primary">{item.value}</span>
                  <span className="text-text-tertiary text-caption">({item.percentage?.toFixed(1) || 0}%)</span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Peak Hours Heatmap */}
      <ChartCard title="Peak Hours Heatmap">
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            {/* Header: hours */}
            <div className="flex">
              <div className="w-12 flex-shrink-0" />
              {HOURS_LABELS.map((h) => (
                <div key={h} className="flex-1 text-center text-[10px] text-text-tertiary pb-1">
                  {h}
                </div>
              ))}
            </div>
            {/* Rows: days */}
            {DAYS_OF_WEEK.map((dayLabel, dayIdx) => (
              <div key={dayIdx} className="flex items-center">
                <div className="w-12 flex-shrink-0 text-caption text-text-secondary pr-2 text-right">
                  {dayLabel}
                </div>
                {Array.from({ length: 16 }, (_, hourIdx) => {
                  const hour = hourIdx + 6;
                  const cell = heatmapData.find((d) => d.day === dayIdx && d.hour === hour);
                  const count = cell?.count || 0;
                  const intensity = count / maxHeatCount;

                  return (
                    <div
                      key={hour}
                      className="flex-1 h-7 m-0.5 rounded-sm transition-all duration-300 flex items-center justify-center"
                      style={{
                        backgroundColor:
                          count === 0
                            ? '#1a1a2e'
                            : `rgba(0, 240, 255, ${0.15 + intensity * 0.7})`,
                        border: count > 0 ? '1px solid rgba(0, 240, 255, 0.2)' : '1px solid transparent',
                      }}
                      title={`${dayLabel} ${hour}:00 - ${count} bookings`}
                    >
                      {count > 0 && (
                        <span className="text-[9px] text-neon-cyan font-mono">{count}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        {/* Heatmap legend */}
        <div className="flex items-center gap-2 mt-3 text-caption text-text-tertiary">
          <span>Less</span>
          {[0, 0.25, 0.5, 0.75, 1].map((intensity) => (
            <div
              key={intensity}
              className="w-5 h-5 rounded-sm"
              style={{
                backgroundColor:
                  intensity === 0
                    ? '#1a1a2e'
                    : `rgba(0, 240, 255, ${0.15 + intensity * 0.7})`,
              }}
            />
          ))}
          <span>More</span>
        </div>
      </ChartCard>

      {/* Row 4: Floor Comparison */}
      <ChartCard title="Floor Comparison">
        <div className="grid grid-cols-2 gap-4">
          {floorComparison.map((floor) => (
            <div key={floor.floorId} className="bg-bg-tertiary rounded-card p-4 border border-border-default">
              <h4 className="font-heading text-subheading text-text-primary mb-3">
                {floor.floorName}
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between text-body-sm">
                  <span className="text-text-secondary">Occupancy</span>
                  <span className="font-mono text-neon-cyan">{(floor.occupancyPct || 0).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between text-body-sm">
                  <span className="text-text-secondary">Total Revenue</span>
                  <span className="font-mono text-neon-green">{formatCurrency(floor.totalRevenue)}</span>
                </div>
                <div className="flex justify-between text-body-sm">
                  <span className="text-text-secondary">Total Bookings</span>
                  <span className="font-mono text-text-primary">{floor.totalBookings}</span>
                </div>
                <div className="flex justify-between text-body-sm">
                  <span className="text-text-secondary">Avg Duration</span>
                  <span className="font-mono text-text-primary">
                    {(floor.avgDurationHours || 0).toFixed(1)}h
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}
